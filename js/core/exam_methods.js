/* 教学对应关系只读投影。判分、掌握度和跨课归属仍由各自主线负责。 */
(function (global) {
  'use strict';

  function rows(kid) {
    var data = global.UNIFIED_LESSONS;
    var map = data && data.exam_methods;
    return map && Object.prototype.hasOwnProperty.call(map, kid) && Array.isArray(map[kid]) ? map[kid] : [];
  }
  function method(kid, id) {
    return rows(kid).find(function (m) { return m.id === id; }) || null;
  }
  function deferred(m) { return m.level === '待核' || m.level === '后置'; }
  function matching(kid, q, response) {
    var id = (q && (q.id || q.question_id)) || '';
    if (!id || id.indexOf(kid + '-') !== 0) return [];
    var ref = id.slice(kid.length + 1);
    var actual = response && response.snapshot || q;
    var source = global.UNIFIED_LESSONS && (global.UNIFIED_LESSONS.question_index || {})[id];
    var ev = global.LearningEvidence;
    if (source && actual && (actual.stem || actual.prompt) && ev && ev.signature &&
        ev.signature(source) !== ev.signature(actual)) return [];
    var blanks = response && (response.wrongBlanks || (response.aiGrading && response.aiGrading.blank_results));
    var wrong = (Array.isArray(blanks) ? blanks : []).filter(function (b) {
      return b && b.index && b.correct !== true;
    }).map(function (b) { return String(b.index); });
    return rows(kid).filter(function (m) {
      return m.practice.concat(m.retest).some(function (tag) {
        var parts = tag.split('#');
        return parts[0] === ref && (!wrong.length || !parts[1] || parts[1].indexOf('.') >= 0 || wrong.indexOf(parts[1]) >= 0);
      });
    });
  }
  function held(kid, q) {
    return matching(kid, q).some(deferred);
  }
  function matchesTarget(kid, q, methodId) {
    var list = matching(kid, q);
    return !list.some(deferred) && list.some(function (m) { return m.id === methodId; });
  }
  function suggest(kid, q) {
    if (!q || !rows(kid).length) return '';
    var ev = global.LearningEvidence;
    if (!ev || !ev.signature || !ev.signature(q)) return '';
    var refs = Object.create(null);
    rows(kid).forEach(function (m) {
      m.practice.concat(m.retest).forEach(function (tag) { refs[kid + '-' + tag.split('#')[0]] = true; });
    });
    var ids = Object.keys(refs).filter(function (id) {
      var original = (global.UNIFIED_LESSONS.question_index || {})[id];
      return original && ev.signature(original) === ev.signature(q);
    });
    if (ids.length !== 1) return '';
    var links = matching(kid, { id: ids[0] });
    return links.length === 1 && !deferred(links[0]) ? links[0].id : '';
  }
  function targets(sid, kid, previous) {
    var out = [];
    function add(id) {
      var m = method(kid, id);
      if (m && !deferred(m) && out.indexOf(id) < 0) out.push(id);
    }
    var answers = previous && previous.responses || {};
    Object.keys(answers).forEach(function (id) {
      var r = answers[id];
      if (!r || (r.correct !== false && !r.hint_used && !r.help_level)) return;
      matching(kid, { id: id }, r).forEach(function (m) { add(m.id); });
    });
    var state = global.Store && global.Store.get();
    var items = state && state.remediation && state.remediation.items || {};
    Object.keys(items).forEach(function (key) {
      var r = items[key];
      if (r && r.subject === sid && r.knowledge_id === kid && r.examMethodId &&
          ['reviewed', 'parked', 'resolved'].indexOf(r.status) < 0) add(r.examMethodId);
    });
    return out;
  }

  // 一道题可能含多种判断。只显示本轮证据，不把整题得分细分成虚构的小问分。
  function feedback(kid, round, evaluation) {
    if (!evaluation || !round || Number(round.round) < 2) return '';
    var summary = evaluation.verification === 'pending' ? '本课待验证' :
      evaluation.verification === 'retained' ? '旧题保持，未见题待验' :
      evaluation.verification === 'assisted' ? '借助帮助完成，下次独立复核' :
      evaluation.verification === 'correct' ? '本课未见题独立通过' : '本课仍有待纠偏步骤';
    var names = [];
    (evaluation.freshCorrectIds || []).forEach(function (id) {
      matching(kid, { id: id }, (round.responses || {})[id]).forEach(function (m) {
        if (!deferred(m) && names.indexOf(m.name) < 0) names.push(m.name);
      });
    });
    if (names.length) summary += ' · 独立答对的题涉及' + names.join('、');
    if (evaluation.repeatedIds.length) summary += ' · 熟题 ' + evaluation.repeatedIds.length + ' 道';
    if (evaluation.unverifiedIds.length) summary += ' · 另有 ' + evaluation.unverifiedIds.length + ' 道待核';
    return summary;
  }

  global.ExamMethods = { rows: rows, method: method, matching: matching, held: held,
    suggest: suggest, matchesTarget: matchesTarget, targets: targets, feedback: feedback };
})(typeof window !== 'undefined' ? window : this);
