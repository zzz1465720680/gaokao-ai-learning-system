/* 仅加载构建清单中的本地课程包；课号、指纹和文件名均不可由题目内容控制。 */
(function (global) {
  'use strict';
  var catalog = global.STUDY_PACK_INDEX;
  if (!catalog || !catalog.versions) return;
  var versions = catalog.versions, data = global.UNIFIED_LESSONS, science = global.SCIENCE_GUIDES;
  var lessonHeaders = Object.assign({}, data.lessons), guideHeaders = Object.assign({}, science.guides);
  var resident = Object.create(null), flights = Object.create(null), scope = null;
  function known(id) {
    return typeof id === 'string' && /^[A-Z][A-Z0-9-]{1,54}$/.test(id) &&
      Object.prototype.hasOwnProperty.call(versions, id) && /^[0-9a-f]{20}$/.test(versions[id]);
  }
  function loaded(id) { return !!resident[id]; }
  function restore(dict, headers, id) {
    if (Object.prototype.hasOwnProperty.call(headers, id)) dict[id] = headers[id];
    else delete dict[id];
  }
  function release(id) {
    if (!resident[id]) return;
    delete resident[id];
    restore(data.lessons, lessonHeaders, id);
    restore(science.guides, guideHeaders, id);
  }
  function retain(ids) {
    scope = Object.create(null);
    (ids || []).forEach(function (id) { if (known(id)) scope[id] = true; });
    Object.keys(resident).forEach(function (id) { if (!scope[id]) release(id); });
  }
  function register(id, version, body) {
    var flight = flights[id];
    if (!known(id) || version !== versions[id] || !flight || !body || typeof body !== 'object' || !scope || !scope[id]) return;
    if ((lessonHeaders[id] && (!body.lesson || body.lesson.id !== id)) ||
        (guideHeaders[id] && (!body.guide || (body.guide.knowledge_id && body.guide.knowledge_id !== id))) ||
        !Array.isArray(body.bank) || !Array.isArray(body.linked) || !Array.isArray(body.unlocked)) return;
    var byId = Object.create(null);
    for (var i = 0; i < body.bank.length; i++) {
      var row = body.bank[i];
      if (!row || typeof row.id !== 'string' || byId[row.id]) return;
      byId[row.id] = row;
    }
    if (body.linked.concat(body.unlocked).some(function (qid) { return !byId[qid]; })) return;
    if (body.lesson) data.lessons[id] = body.lesson;
    if (body.guide) science.guides[id] = body.guide;
    resident[id] = { byId: byId, linked: body.linked, unlocked: body.unlocked };
  }
  function ensure(id) {
    if (!known(id) || loaded(id)) return Promise.resolve({ ok: true, skipped: true });
    if (!scope || !scope[id]) return Promise.resolve({ ok: false, error: '课程上下文已切换' });
    if (flights[id]) return flights[id].promise;
    var doc = global.document;
    if (!doc || !doc.createElement || !doc.head) return Promise.resolve({ ok: false, error: '本地课程脚本不可用' });
    var record = flights[id] = {};
    record.promise = new Promise(function (resolve) {
      var script = doc.createElement('script');
      var ended = false;
      var timer = global.setTimeout(function () { finish('课程资料加载超时'); }, 12000);
      function finish(error) {
        if (ended) return;
        ended = true;
        global.clearTimeout(timer);
        script.onload = script.onerror = null;
        if (script.parentNode) script.parentNode.removeChild(script);
        if (flights[id] === record) delete flights[id];
        resolve(loaded(id) ? { ok: true } : { ok: false, error: error || '课程资料版本不一致，请刷新或重试' });
      }
      script.onload = function () { finish('课程资料版本不一致，请刷新或重试'); };
      script.onerror = function () { finish('本地课程资料未找到'); };
      script.async = true;
      script.src = 'js/data/study-packs/' + id + '.js?v=' + versions[id];
      doc.head.appendChild(script);
    });
    return record.promise;
  }
  function bankFor(id, kind, sid) {
    var pkt = resident[id];
    return pkt ? pkt[kind].map(function (qid) { return pkt.byId[qid]; })
      .filter(function (q) { return q && (!sid || q.subject === sid); }) : [];
  }
  function bankQuestion(id) {
    var kids = Object.keys(resident);
    for (var i = 0; i < kids.length; i++) {
      var row = resident[kids[i]].byId[id];
      if (row) return row;
    }
    return null;
  }
  global.StudyPacks = Object.freeze({
    known: known, loaded: loaded, needs: function (id) { return known(id) && !loaded(id); },
    register: register, ensure: ensure, retain: retain,
    bankFor: bankFor, bankQuestion: bankQuestion, bankCount: catalog.bank.count
  });
})(typeof window !== 'undefined' ? window : this);
