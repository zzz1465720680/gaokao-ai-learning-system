/* Personal reading aids. Separate from answers, course completion and mastery. */
(function (global) {
  'use strict';
  function plain(value) { return !!value && typeof value === 'object' && !Array.isArray(value); }
  function copy(value) { return JSON.parse(JSON.stringify(value)); }
  function clean(value, size) { return typeof value === 'string' ? value.slice(0, size) : ''; }
  // 快捷提问只代表一次问答。旧版会把它复制到批注里，读取时只识别完整模板，不动原记录。
  var doubtPrompts = {
    region: '请结合截图和我在图中圈画或批注的内容，直接帮我讲清楚这里的关键点。',
    step: '请帮我讲清楚这一步的推导理由和适用条件。',
    notes: '请结合我写在页面或便签上的笔记，解答我在笔记里标出的问题。',
    example: '我还是有点模糊，能举一个具体小例子对比说明吗？',
    translate: '请进一步讲解这句话的语法结构、重点词义与考点用法。',
    explain: '请帮我解释这处疑惑，重点说明条件和这一步的理由。'
  };
  function personalNote(value) {
    var text = String(value || '').trim();
    return Object.keys(doubtPrompts).some(function (key) { return doubtPrompts[key] === text; }) ? '' : text;
  }
  function doubtContent(doubt) {
    var gr = doubt.geminiReview;
    var note = personalNote(doubt.note);
    var quote = personalNote(doubt.quote);
    if (doubt.kind === 'region') {
      // 框选生成的附件标记和题号已另有结构化字段。数学括号和原文中的题号照留。
      quote = quote.replace(/（含图：[^（）]*）$/, '').replace(/^\[(?:题目 [\w:-]+|框选区域)\]$/, '');
    }
    return {
      note: note,
      quote: quote === note ? '' : quote,
      clarify: gr && gr.status === 'clarify' && !gr.repliedAt && !doubt.resolvedAt ? gr.message : ''
    };
  }
  function pushSnapshotSafe() {
    if (global.Store && typeof Store.pushMobileSnapshot === 'function') {
      try { Store.pushMobileSnapshot(); } catch (e) {}
    }
  }
  function sanitizeRegion(raw) {
    if (!plain(raw)) return null;
    function clamp01(v) {
      var n = Number(v);
      if (!isFinite(n)) return 0;
      return Math.round(Math.max(0, Math.min(1, n)) * 10000) / 10000;
    }
    var out = {
      anchorKind: clean(raw.anchorKind, 32) || 'block',
      anchorKey: clean(raw.anchorKey, 160),
      anchorIndex: Math.max(0, Math.min(2000, Number(raw.anchorIndex) || 0)),
      tag: clean(raw.tag, 24),
      textHint: clean(raw.textHint, 240),
      occurrence: Math.max(0, Math.min(1000, Number(raw.occurrence) || 0)),
      rx: clamp01(raw.rx),
      ry: clamp01(raw.ry),
      rw: clamp01(raw.rw),
      rh: clamp01(raw.rh)
    };
    if (raw.questionId) out.questionId = clean(raw.questionId, 120);
    if (raw.figureSrc) out.figureSrc = clean(raw.figureSrc, 260);
    if (raw.sectionTitle) out.sectionTitle = clean(raw.sectionTitle, 160);
    if (raw.pxY != null && isFinite(Number(raw.pxY))) {
      out.pxY = Math.round(Math.max(-2000, Math.min(40000, Number(raw.pxY))) * 10) / 10;
    }
    if (raw.pxH != null && isFinite(Number(raw.pxH)) && Number(raw.pxH) > 0) {
      out.pxH = Math.round(Math.max(1, Math.min(20000, Number(raw.pxH))) * 10) / 10;
    }
    return out;
  }
  function sanitizeCapture(raw) {
    if (!plain(raw) || typeof raw.id !== 'string' || !raw.id) return null;
    var cid = clean(raw.id, 80);
    if (!/^[A-Za-z0-9_-]{3,80}$/.test(cid)) return null;
    var out = {
      id: cid,
      url: clean(raw.url || ('/api/doubts/capture/' + cid + '.png'), 180),
      path: clean(raw.path || ('server/data/doubt_captures/' + cid + '.png'), 200),
      width: Math.max(0, Math.min(4096, Math.round(Number(raw.width) || 0))),
      height: Math.max(0, Math.min(4096, Math.round(Number(raw.height) || 0))),
      hasInk: !!raw.hasInk
    };
    return out;
  }
  function sanitizeQaList(raw) {
    if (!Array.isArray(raw)) return [];
    var out = [];
    for (var i = 0; i < raw.length; i++) {
      var row = raw[i];
      if (!plain(row)) continue;
      var q = clean(String(row.q != null ? row.q : '').trim(), 500);
      var a = clean(String(row.a != null ? row.a : '').trim(), 800);
      if (!q && !a) continue;
      var item = { q: q, a: a, at: clean(String(row.at || ''), 40) };
      if (row.hadImage) item.hadImage = true;
      out.push(item);
    }
    return out.slice(-6);
  }
  function sanitizeGeminiReview(raw) {
    if (!plain(raw)) return null;
    var st = String(raw.status || '').trim();
    if (st !== 'resolved' && st !== 'review_brief' && st !== 'clarify') return null;
    var out = {
      status: st,
      message: clean(String(raw.message != null ? raw.message : '').trim(), 800),
      reviewedAt: clean(String(raw.reviewedAt || ''), 40)
    };
    if (raw.targetRound != null && isFinite(Number(raw.targetRound)) && Number(raw.targetRound) > 0) {
      out.targetRound = Math.round(Number(raw.targetRound));
    }
    if (raw.repliedAt) out.repliedAt = clean(String(raw.repliedAt || ''), 40);
    return out;
  }
  function hasLoopbackServer() {
    var loc = global.location;
    if (!loc || (loc.protocol !== 'http:' && loc.protocol !== 'https:')) return false;
    var host = String(loc.hostname || '').toLowerCase();
    return host === '127.0.0.1' || host === 'localhost' || host === '::1';
  }
  function lookup(key) {
    if (typeof key !== 'string' || key.length > 180) return null;
    var cut = key.indexOf(':'), subject = key.slice(0, cut), id = key.slice(cut + 1), lesson;
    if (subject === 'page') {
      var cut2 = id.indexOf(':');
      var pageKind = cut2 > 0 ? id.slice(0, cut2) : id;
      var pageId = cut2 > 0 ? id.slice(cut2 + 1) : 'default';
      var r = root();
      var savedBucket = r && r.courses && plain(r.courses[key]) ? r.courses[key] : null;
      var meta = savedBucket && plain(savedBucket.meta) ? savedBucket.meta : null;
      var fallbackTitles = {
        chineseWorkbench: '语文训练',
        remediationStudy: '错题补习',
        paperStudy: '试卷练习',
        topicTest: '专题综合测试',
        physicsCheck: '物理独立检测',
        lesson: '英语课程'
      };
      var fallbackSubj = {
        chineseWorkbench: 'chinese',
        physicsCheck: 'physics',
        lesson: 'english'
      };
      return {
        key: key,
        subject: (meta && meta.subject) || fallbackSubj[pageKind] || 'general',
        id: pageId,
        title: (meta && meta.title) || fallbackTitles[pageKind] || pageKind,
        pageKind: (meta && meta.pageKind) || pageKind,
        isGenericPage: true
      };
    }
    if (subject === 'english') {
      if (/^K:/.test(id)) lesson = global.CourseContent && CourseContent.lesson(id.slice(2));
      else if (/^M:/.test(id)) lesson = global.COURSE_CONTENT && COURSE_CONTENT.materials[id.slice(2)];
    } else if (subject === 'extracurricular') {
      lesson = global.EXTRACURRICULAR_DATA && EXTRACURRICULAR_DATA.lessons && EXTRACURRICULAR_DATA.lessons[id];
    } else {
      var api = global.SubjectLearning && SubjectLearning.get(subject);
      lesson = api && api.lesson(id);
    }
    return lesson ? { key: key, subject: subject, id: id, title: lesson.title } : null;
  }
  function current() {
    if (!global.App || !global.SubjectLearning) return null;
    var ui = Store.get().ui, page = App.current(), subject, id, c;
    if (page === 'courseStudy') {
      subject = 'english'; id = ui.contentContext || 'K:GRAM-0001';
      c = ((Store.get().contentLearning || {}).contexts || {})[id];
    } else if (page === 'physicsStudy' || page === 'subjectStudy') {
      subject = page === 'physicsStudy' ? 'physics' : ui.studySubject || Subjects.active();
      var api = SubjectLearning.get(subject); if (!api) return null;
      id = (subject === 'physics' ? ui.physicsLesson : (ui.subjectLessons || {})[subject]) || (api.next() || {}).id;
      c = api.state().contexts[id];
    } else if (page === 'extracurricular' && global.Pages && Pages.extracurricular && typeof Pages.extracurricular.activeLessonId === 'function') {
      subject = 'extracurricular';
      id = Pages.extracurricular.activeLessonId();
      if (!id) return null;
    } else return null;
    var course = lookup(subject + ':' + id); if (!course) return null;
    var t = c && c.teaching || {};
    course.round = c && c.round || 1;
    course.stage = t.stage === 'reading' ? 'concepts' : t.stage || (id.indexOf('M:') === 0 ? 'material' : 'concepts');
    course.example = Number.isInteger(t.example) && t.example >= 0 ? t.example : 0;
    course.exampleKey = clean(t.exampleKey, 4000);
    return course;
  }
  function pageContext() {
    var cur = current();
    if (cur) return cur;
    if (!global.App || !global.Store) return null;
    var page = App.current();
    var S = Store.get() || {};
    var ui = S.ui || {};
    var docTitle = '';
    try {
      var pt = global.document && global.document.getElementById && global.document.getElementById('pageTitle');
      if (pt) docTitle = String(pt.textContent || '').trim();
    } catch (e) {}
    if (page === 'chineseWorkbench' || page === 'chinese-workbench') {
      var wb = S.chineseWorkbench || {};
      var sliceId = clean(String(wb.activeSliceId || 'default'), 80) || 'default';
      var artEl = global.document && global.document.querySelector && global.document.querySelector('.cwb-article-title, .cwb-card h2, .cwb-card h3');
      var wbTitle = (artEl && String(artEl.textContent || '').trim()) || docTitle || '语文训练';
      return {
        key: 'page:chineseWorkbench:' + sliceId,
        subject: 'chinese',
        id: sliceId,
        title: '语文训练 · ' + clean(wbTitle, 80),
        pageKind: 'chineseWorkbench',
        round: 1,
        stage: 'workbench',
        example: 0,
        exampleKey: '',
        isGenericPage: true
      };
    }
    if (page === 'remediationStudy') {
      var rid = clean(String(ui.remediationId || 'default'), 80) || 'default';
      return {
        key: 'page:remediationStudy:' + rid,
        subject: (ui.studySubject || (global.Subjects && Subjects.active ? Subjects.active() : 'general')),
        id: rid,
        title: clean(docTitle || '错题补习', 100),
        pageKind: 'remediationStudy',
        round: 1,
        stage: 'remediation',
        example: 0,
        exampleKey: '',
        isGenericPage: true
      };
    }
    if (page === 'paperStudy') {
      var pid = clean(String(ui.paperId || 'default'), 80) || 'default';
      var paper = (global.Papers && typeof Papers.get === 'function') ? Papers.get(pid) : null;
      return {
        key: 'page:paperStudy:' + pid,
        subject: (paper && paper.subject) || 'english',
        id: pid,
        title: clean((paper && paper.title) || docTitle || '试卷练习', 100),
        pageKind: 'paperStudy',
        round: 1,
        stage: 'paper',
        example: 0,
        exampleKey: '',
        isGenericPage: true
      };
    }
    if (page === 'topicTest') {
      var tt = plain(ui.topicTest) ? ui.topicTest : {};
      var tSubj = clean(String(tt.subject || (global.Subjects && Subjects.active ? Subjects.active() : 'general')), 32) || 'general';
      var tId = clean(String(tt.runId || tt.id || tSubj), 80) || tSubj;
      return {
        key: 'page:topicTest:' + tId,
        subject: tSubj,
        id: tId,
        title: clean(docTitle || '专题综合测试', 100),
        pageKind: 'topicTest',
        round: 1,
        stage: 'topicTest',
        example: 0,
        exampleKey: '',
        isGenericPage: true
      };
    }
    if (page === 'physicsCheck') {
      var pcId = clean(String(ui.physicsCheck || 'default'), 80) || 'default';
      return {
        key: 'page:physicsCheck:' + pcId,
        subject: 'physics',
        id: pcId,
        title: clean(docTitle || ('物理独立检测 · ' + pcId), 100),
        pageKind: 'physicsCheck',
        round: 1,
        stage: 'physicsCheck',
        example: 0,
        exampleKey: '',
        isGenericPage: true
      };
    }
    if (page === 'lesson') {
      var dayId = clean(String(ui.lessonDay || '1'), 40) || '1';
      return {
        key: 'page:lesson:' + dayId,
        subject: 'english',
        id: 'day' + dayId,
        title: clean(docTitle || ('英语第 ' + dayId + ' 天'), 100),
        pageKind: 'lesson',
        round: 1,
        stage: 'lesson',
        example: 0,
        exampleKey: '',
        isGenericPage: true
      };
    }
    return null;
  }
  var MAX_QUESTION_TURNS = 40;
  function root(create) {
    var s = Store.get();
    if (s.studySupport == null && create) s.studySupport = { version: 1, courses: {}, questionChats: {}, mistakeAttributions: {} };
    if (!plain(s.studySupport) || !plain(s.studySupport.courses)) return null;
    if (create && !plain(s.studySupport.questionChats)) s.studySupport.questionChats = {};
    if (create && !plain(s.studySupport.mistakeAttributions)) s.studySupport.mistakeAttributions = {};
    return s.studySupport;
  }
  function bucket(course, create) {
    if (!course || !course.key) return null;
    if (!course.isGenericPage && !lookup(course.key)) return null;
    if (course.isGenericPage && String(course.key).indexOf('page:') !== 0) return null;
    var r = root(create); if (!r) return null;
    if (!Object.prototype.hasOwnProperty.call(r.courses, course.key) && create) r.courses[course.key] = { positions: {}, doubts: {} };
    var b = r.courses[course.key];
    if (!plain(b)) return null;
    if (create && course.isGenericPage) {
      b.meta = {
        subject: clean(course.subject, 32) || 'general',
        title: clean(course.title, 120) || '学习页面',
        pageKind: clean(course.pageKind, 48) || '',
        id: clean(course.id, 100) || ''
      };
    }
    return b;
  }
  function location(course) { return course.round + ':' + course.stage + ':' + (course.exampleKey || course.example); }
  function position(course) { var b = bucket(course); return b && plain(b.positions) && plain(b.positions[location(course)]) ? copy(b.positions[location(course)]) : null; }
  function savePosition(course, value) {
    var b = bucket(course, true); if (!b || !plain(value)) return { ok: false, reason: '阅读位置未保存，请检查本机存储。' };
    b.positions = plain(b.positions) ? b.positions : {};
    b.positions[location(course)] = {
      text: clean(value.text, 240), tag: clean(value.tag, 20), occurrence: Math.max(0, Math.min(1000, Number(value.occurrence) || 0)),
      offset: Math.max(-12000, Math.min(12000, Number(value.offset) || 0)), y: Math.max(0, Math.min(1000000, Number(value.y) || 0)), at: new Date().toISOString()
    };
    return Store.save();
  }
  function chat(course) {
    var b = bucket(course), saved = b && b.chat;
    if (!plain(saved)) return { turns: [], draft: '', quote: '', context: '', interrupted: false };
    return { turns: (Array.isArray(saved.turns) ? saved.turns : []).filter(function (row) { return plain(row) && ['user', 'assistant'].indexOf(row.role) >= 0 && typeof row.content === 'string'; }).map(function (row) {
      return { role: row.role, content: clean(row.content, 200000), quote: clean(row.quote, 2000), hadImage: !!row.hadImage };
    }), draft: clean(saved.draft, 2000), quote: clean(saved.quote, 2000), context: clean(saved.context, 1600), interrupted: saved.interrupted === true };
  }
  function saveChat(course, value, immediate) {
    if (!plain(value) || !Array.isArray(value.turns)) return { ok: false, reason: '对话数据格式无效。' };
    var b = bucket(course, true); if (!b) return { ok: false, reason: '本课对话暂未保存，请保留页面。' };
    b.chat = { turns: value.turns.filter(function (row) { return plain(row); }).map(function (row) { return { role: row.role, content: clean(row.content, 200000), quote: clean(row.quote, 2000), hadImage: !!row.hadImage }; }),
      draft: clean(value.draft, 2000), quote: clean(value.quote, 2000), context: clean(value.context, 1600), interrupted: value.interrupted === true, at: new Date().toISOString() };
    return Store.save(!!immediate);
  }
  function clearChat(course) {
    if (!course || !course.key || !lookup(course.key)) return { ok: false, reason: '课程已变化。' };
    return Store.transaction(function () { var b = bucket(course, true); if (!b) return { ok: false, reason: '对话记录不可用。' }; b.chat = { turns: [], draft: '', quote: '', context: '', interrupted: false }; return { ok: true }; });
  }
  function doubts(course, includeResolved) {
    var b = bucket(course);
    return b && plain(b.doubts) ? Object.values(b.doubts).filter(function (d) { return plain(d) && d.id && typeof d.quote === 'string' && (includeResolved || !d.resolvedAt); }).map(copy).sort(function (a, b) { return (b.createdAt || '').localeCompare(a.createdAt || ''); }) : [];
  }
  function addDoubt(course, snapshot, anchor) {
    if (!course || (!course.isGenericPage && !lookup(course.key)) || !snapshot) return { ok: false, reason: '请先选中要记下的原文。' };
    var kind = snapshot.kind === 'region' ? 'region' : (snapshot.kind === 'ask' ? 'ask' : 'selection');
    var quoteText = clean(String(snapshot.text || '').trim(), 2000);
    if (!quoteText && kind === 'region') quoteText = '[框选区域]';
    if (!quoteText && kind === 'ask') quoteText = '[课程提问]';
    if (!quoteText || quoteText.length > 2000) return { ok: false, reason: '请先选中要记下的原文。' };
    var noteText = clean(personalNote(snapshot.note), 1200);
    var regionInfo = sanitizeRegion(snapshot.region);
    var captureInfo = sanitizeCapture(snapshot.capture);
    var initQa = sanitizeQaList(snapshot.qa);
    var res = Store.transaction(function () {
      var b = bucket(course, true); if (!b) return { ok: false, reason: '疑惑记录不可用。' };
      b.doubts = plain(b.doubts) ? b.doubts : {};
      if (kind === 'selection') {
        var existing = doubts(course, true).find(function (d) {
          return (d.kind || 'selection') === 'selection' && d.quote === quoteText && d.stage === course.stage && d.exampleKey === course.exampleKey && d.example === course.example;
        });
        if (existing) {
          var ex = b.doubts[existing.id];
          ex.resolvedAt = '';
          ex.reopenedAt = new Date().toISOString();
          if (noteText) ex.note = noteText;
          if (captureInfo) ex.capture = captureInfo;
          if (regionInfo) ex.region = regionInfo;
          if (initQa.length) ex.qa = sanitizeQaList((ex.qa || []).concat(initQa));
          ex.updatedAt = new Date().toISOString();
          return { ok: true, id: existing.id, existing: true };
        }
      }
      var preferredId = (typeof snapshot.id === 'string' && /^[A-Za-z0-9_-]{3,80}$/.test(snapshot.id) && !b.doubts[snapshot.id])
        ? snapshot.id
        : Store.uid('doubt');
      var nowIso = new Date().toISOString();
      var item = {
        id: preferredId,
        kind: kind,
        quote: quoteText,
        note: noteText,
        context: clean(snapshot.adjacent, 1600),
        stage: course.stage || 'concepts',
        example: Number.isInteger(course.example) ? course.example : 0,
        exampleKey: clean(course.exampleKey, 4000),
        round: Number(course.round) || 1,
        anchor: anchor ? copy(anchor) : null,
        region: regionInfo,
        capture: captureInfo,
        createdAt: nowIso,
        updatedAt: nowIso,
        resolvedAt: ''
      };
      if (initQa.length) item.qa = initQa;
      b.doubts[preferredId] = item;
      return { ok: true, id: preferredId };
    });
    if (res && res.ok) pushSnapshotSafe();
    return res;
  }
  function getDoubt(course, id) {
    if (!course || !id) return null;
    var b = bucket(course);
    var d = b && plain(b.doubts) && plain(b.doubts[id]) ? b.doubts[id] : null;
    return d ? copy(d) : null;
  }
  function recordDoubtQa(course, id, entry) {
    if (!course || !id || !plain(entry)) return { ok: false, reason: '问答同步参数无效。' };
    var qText = clean(String(entry.q != null ? entry.q : '').trim(), 500);
    var aText = clean(String(entry.a != null ? entry.a : '').trim(), 800);
    if (!qText && !aText) return { ok: false, reason: '问答内容为空。' };
    var res = Store.transaction(function () {
      var b = bucket(course), d = b && b.doubts && b.doubts[id];
      if (!d) return { ok: false, reason: '疑惑记录已变化。' };
      var list = sanitizeQaList(d.qa);
      var nowIso = clean(String(entry.at || ''), 40) || new Date().toISOString();
      var updated = false;
      if (entry.updateLastAnswer && list.length) {
        var last = list[list.length - 1];
        if ((!qText || last.q === qText) && !last.a) {
          last.a = aText;
          last.at = nowIso;
          if (entry.hadImage) last.hadImage = true;
          updated = true;
        }
      }
      if (!updated) {
        var row = { q: qText, a: aText, at: nowIso };
        if (entry.hadImage) row.hadImage = true;
        list.push(row);
      }
      d.qa = list.slice(-6);
      if (!personalNote(d.note) && personalNote(qText)) d.note = clean(qText, 1200);
      d.updatedAt = new Date().toISOString();
      return { ok: true, doubt: copy(d) };
    });
    if (res && res.ok) pushSnapshotSafe();
    return res;
  }
  function updateDoubt(course, id, patch) {
    if (!course || !id || !plain(patch)) return { ok: false, reason: '疑惑更新参数无效。' };
    var res = Store.transaction(function () {
      var b = bucket(course), d = b && b.doubts && b.doubts[id];
      if (!d) return { ok: false, reason: '疑惑记录已变化。' };
      var nowIso = new Date().toISOString();
      if (Object.prototype.hasOwnProperty.call(patch, 'note')) {
        d.note = clean(String(patch.note != null ? patch.note : '').trim(), 1200);
        if (d.geminiReview && d.geminiReview.status === 'clarify' && d.note) {
          d.geminiReview.repliedAt = nowIso;
        }
      }
      if (Object.prototype.hasOwnProperty.call(patch, 'quote')) {
        var q = clean(String(patch.quote != null ? patch.quote : '').trim(), 2000);
        if (q) d.quote = q;
      }
      if (Object.prototype.hasOwnProperty.call(patch, 'capture')) {
        d.capture = patch.capture ? sanitizeCapture(patch.capture) : null;
      }
      if (Object.prototype.hasOwnProperty.call(patch, 'region')) {
        d.region = patch.region ? sanitizeRegion(patch.region) : null;
      }
      d.updatedAt = nowIso;
      return { ok: true, doubt: copy(d) };
    });
    if (res && res.ok) pushSnapshotSafe();
    return res;
  }
  function removeDoubt(course, id) {
    if (!course || !id) return { ok: false, reason: '疑惑记录无效。' };
    var removedCaptureId = '';
    var res = Store.transaction(function () {
      var b = bucket(course), d = b && b.doubts && b.doubts[id];
      if (!d) return { ok: false, reason: '疑惑记录已变化。' };
      if (d.capture && d.capture.id) removedCaptureId = d.capture.id;
      delete b.doubts[id];
      return { ok: true, captureId: removedCaptureId };
    });
    if (res && res.ok) pushSnapshotSafe();
    return res;
  }
  function resolveDoubt(course, id, resolved) {
    var res = Store.transaction(function () {
      var b = bucket(course), d = b && b.doubts && b.doubts[id];
      if (!d) return { ok: false, reason: '疑惑记录已变化。' };
      var nowIso = new Date().toISOString();
      if (resolved) {
        d.resolvedAt = nowIso;
        d.resolvedBy = 'user';
      } else {
        d.resolvedAt = '';
        d.resolvedBy = '';
        d.reopenedAt = nowIso;
      }
      d.updatedAt = nowIso;
      return { ok: true };
    });
    if (res && res.ok) pushSnapshotSafe();
    return res;
  }
  function applyGeminiReviews(payload) {
    var items = plain(payload) && plain(payload.items) ? payload.items : (plain(payload) ? payload : null);
    if (!items) return { ok: true, changed: 0, resolved: 0, clarify: 0, review_brief: 0 };
    var ids = Object.keys(items);
    if (!ids.length) return { ok: true, changed: 0, resolved: 0, clarify: 0, review_brief: 0 };
    var summary = { ok: true, changed: 0, resolved: 0, clarify: 0, review_brief: 0 };
    var res = Store.transaction(function () {
      var r = root(false);
      if (!r || !plain(r.courses)) return summary;
      var courseKeys = Object.keys(r.courses);
      for (var i = 0; i < ids.length; i++) {
        var did = ids[i];
        var raw = items[did];
        var rev = sanitizeGeminiReview(raw);
        if (!rev) continue;
        var targetId = clean(String((raw && raw.id) || did), 80);
        if (!targetId) continue;
        var found = null;
        var ck = clean(String((raw && raw.courseKey) || ''), 180);
        if (ck && plain(r.courses[ck]) && plain(r.courses[ck].doubts) && plain(r.courses[ck].doubts[targetId])) {
          found = r.courses[ck].doubts[targetId];
        } else {
          for (var j = 0; j < courseKeys.length; j++) {
            var b = r.courses[courseKeys[j]];
            if (plain(b) && plain(b.doubts) && plain(b.doubts[targetId])) {
              found = b.doubts[targetId];
              break;
            }
          }
        }
        if (!found) continue;
        var prev = found.geminiReview;
        var sameRev = !!(prev && prev.status === rev.status && prev.message === rev.message && prev.reviewedAt === rev.reviewedAt && (prev.targetRound || 0) === (rev.targetRound || 0));
        if (sameRev && (rev.status !== 'resolved' || !!found.resolvedAt)) continue;
        var nowIso = new Date().toISOString();
        if (rev.status === 'resolved') {
          if (found.reopenedAt && rev.reviewedAt && found.reopenedAt > rev.reviewedAt) {
            continue;
          }
          var wasResolved = !!found.resolvedAt;
          found.resolvedAt = found.resolvedAt || rev.reviewedAt || nowIso;
          if (!wasResolved) found.resolvedBy = 'gemini';
          found.geminiReview = rev;
          found.updatedAt = nowIso;
          if (!wasResolved) {
            summary.resolved++;
            summary.changed++;
          } else if (!sameRev) {
            summary.changed++;
          }
        } else {
          if (prev && prev.reviewedAt === rev.reviewedAt && prev.repliedAt) {
            rev.repliedAt = prev.repliedAt;
          }
          found.geminiReview = rev;
          found.updatedAt = nowIso;
          summary[rev.status]++;
          summary.changed++;
        }
      }
      return summary;
    });
    if (res && res.changed > 0) pushSnapshotSafe();
    return res || summary;
  }
  function syncGeminiReviews() {
    if (!hasLoopbackServer() || typeof global.fetch !== 'function') {
      return Promise.resolve({ ok: true, changed: 0, resolved: 0, clarify: 0, review_brief: 0 });
    }
    return global.fetch('/api/doubts/reviews', { cache: 'no-store' })
      .then(function (r) { return r && r.ok ? r.json() : null; })
      .then(function (json) {
        if (!json || !json.ok || !json.data) return { ok: true, changed: 0, resolved: 0, clarify: 0, review_brief: 0 };
        var applied = applyGeminiReviews(json.data);
        if (applied && applied.changed > 0) {
          if (global.DoubtAnnotator && typeof DoubtAnnotator.renderPins === 'function') {
            DoubtAnnotator.renderPins();
            if (typeof DoubtAnnotator.syncEntryButtons === 'function') DoubtAnnotator.syncEntryButtons();
          }
          var cur = current();
          if (cur && global.StudyExperience && typeof StudyExperience.refreshDoubts === 'function') {
            StudyExperience.refreshDoubts(cur);
          }
          if (global.App && typeof App.current === 'function' && App.current() === 'studyDoubts' && typeof App.rerender === 'function') {
            App.rerender();
          }
          if (applied.clarify && global.UI && typeof UI.toast === 'function') {
            UI.toast('有 ' + applied.clarify + ' 处疑惑需要补充说明。');
          }
        }
        return applied;
      })
      .catch(function () {
        return { ok: false, changed: 0, resolved: 0, clarify: 0, review_brief: 0 };
      });
  }
  function allDoubts(includeResolved) {
    var r = root(); if (!r) return [];
    return Object.keys(r.courses).reduce(function (rows, key) { var course = lookup(key); return course ? rows.concat(doubts(course, !!includeResolved).map(function (d) { return { course: course, doubt: d }; })) : rows; }, []);
  }
  function normalizeQuestionKey(key) {
    if (typeof key !== 'string') return '';
    var k = key.trim();
    if (!k || k.length > 200) return '';
    return k;
  }
  function questionChatsMap(create) {
    var r = root(create);
    if (!r) return null;
    if (!plain(r.questionChats)) {
      if (!create) return null;
      r.questionChats = {};
    }
    return r.questionChats;
  }
  function questionChat(key) {
    var k = normalizeQuestionKey(key);
    var map = k ? questionChatsMap(false) : null;
    var saved = map && plain(map[k]) ? map[k] : null;
    if (!saved) return { turns: [], draft: '', interrupted: false, at: '' };
    var turns = (Array.isArray(saved.turns) ? saved.turns : []).filter(function (row) {
      return plain(row) && (row.role === 'user' || row.role === 'assistant') && typeof row.content === 'string';
    }).slice(-MAX_QUESTION_TURNS).map(function (row) {
      var item = { role: row.role, content: clean(row.content, 200000) };
      if (row.at) item.at = clean(row.at, 40);
      if (row.escalated === true) item.escalated = true;
      return item;
    });
    return {
      turns: turns,
      draft: clean(saved.draft, 2000),
      interrupted: saved.interrupted === true,
      at: clean(saved.at, 40)
    };
  }
  function saveQuestionChat(key, value, immediate) {
    var k = normalizeQuestionKey(key);
    if (!k || !plain(value)) return { ok: false, reason: '追问记录键无效，暂未保存。' };
    var map = questionChatsMap(true);
    if (!map) return { ok: false, reason: '追问记录暂未保存，请保留页面。' };
    var turns = (Array.isArray(value.turns) ? value.turns : []).filter(function (row) {
      return plain(row) && (row.role === 'user' || row.role === 'assistant') && typeof row.content === 'string';
    }).slice(-MAX_QUESTION_TURNS).map(function (row) {
      var item = { role: row.role, content: clean(row.content, 200000) };
      if (row.at) item.at = clean(row.at, 40);
      if (row.escalated === true) item.escalated = true;
      return item;
    });
    var draft = clean(value.draft, 2000);
    var interrupted = value.interrupted === true;
    if (!turns.length && !draft && !interrupted) {
      if (Object.prototype.hasOwnProperty.call(map, k)) {
        delete map[k];
        return Store.save(!!immediate);
      }
      return { ok: true };
    }
    map[k] = {
      turns: turns,
      draft: draft,
      interrupted: interrupted,
      at: new Date().toISOString()
    };
    return Store.save(!!immediate);
  }
  function clearQuestionChat(key) {
    var k = normalizeQuestionKey(key);
    if (!k) return { ok: false, reason: '追问记录键无效。' };
    return Store.transaction(function () {
      var map = questionChatsMap(false);
      if (map && Object.prototype.hasOwnProperty.call(map, k)) delete map[k];
      return { ok: true };
    });
  }
  function questionChatCount(key) {
    var saved = questionChat(key);
    return saved.turns.filter(function (t) { return t.role === 'user'; }).length;
  }
  function mistakeAttrMap(create) {
    var r = root(create);
    if (!r) return null;
    if (!plain(r.mistakeAttributions)) {
      if (!create) return null;
      r.mistakeAttributions = {};
    }
    return r.mistakeAttributions;
  }
  function mistakeAttribution(key) {
    var k = normalizeQuestionKey(key);
    var map = k ? mistakeAttrMap(false) : null;
    var saved = map && plain(map[k]) ? map[k] : null;
    if (!saved) return null;
    return {
      note: clean(saved.note, 600),
      source: clean(saved.source, 32) || 'user',
      updatedAt: clean(saved.updatedAt, 40),
      subject: clean(saved.subject, 32),
      kid: clean(saved.kid, 80),
      round: Number(saved.round) || 1,
      qid: clean(saved.qid, 120)
    };
  }
  function saveMistakeAttribution(key, value, immediate) {
    var k = normalizeQuestionKey(key);
    if (!k || !plain(value)) return { ok: false, reason: '错题归因键无效，暂未保存。' };
    var map = mistakeAttrMap(true);
    if (!map) return { ok: false, reason: '错题归因暂未保存，请保留页面。' };
    var note = clean(String(value.note != null ? value.note : '').trim(), 600);
    if (!note) {
      if (Object.prototype.hasOwnProperty.call(map, k)) {
        delete map[k];
        var delRes = Store.save(!!immediate);
        if (immediate && typeof Store.pushMobileSnapshot === 'function') {
          try { Store.pushMobileSnapshot(); } catch (e) {}
        }
        return delRes;
      }
      return { ok: true };
    }
    map[k] = {
      note: note,
      source: clean(value.source, 32) || 'user',
      updatedAt: new Date().toISOString(),
      subject: clean(value.subject, 32),
      kid: clean(value.kid, 80),
      round: Number(value.round) || 1,
      qid: clean(value.qid, 120)
    };
    var res = Store.save(!!immediate);
    if (immediate && typeof Store.pushMobileSnapshot === 'function') {
      try { Store.pushMobileSnapshot(); } catch (e) {}
    }
    return res;
  }
  function clearMistakeAttribution(key) {
    var k = normalizeQuestionKey(key);
    if (!k) return { ok: false, reason: '错题归因键无效。' };
    var res = Store.transaction(function () {
      var map = mistakeAttrMap(false);
      if (map && Object.prototype.hasOwnProperty.call(map, k)) delete map[k];
      return { ok: true };
    });
    if (res && res.ok && typeof Store.pushMobileSnapshot === 'function') {
      try { Store.pushMobileSnapshot(); } catch (e) {}
    }
    return res;
  }
  global.StudySupport = { current: current, pageContext: pageContext, lookup: lookup, location: location, position: position, savePosition: savePosition,
    doubtPrompts: doubtPrompts, doubtContent: doubtContent,
    chat: chat, saveChat: saveChat, clearChat: clearChat, doubts: doubts, getDoubt: getDoubt, addDoubt: addDoubt, recordDoubtQa: recordDoubtQa, updateDoubt: updateDoubt, removeDoubt: removeDoubt, resolveDoubt: resolveDoubt, allDoubts: allDoubts,
    applyGeminiReviews: applyGeminiReviews, syncGeminiReviews: syncGeminiReviews,
    questionChat: questionChat, saveQuestionChat: saveQuestionChat, clearQuestionChat: clearQuestionChat, questionChatCount: questionChatCount,
    mistakeAttribution: mistakeAttribution, saveMistakeAttribution: saveMistakeAttribution, clearMistakeAttribution: clearMistakeAttribution };
})(window);
