/* 首学、复习与试卷订正共用考法展示。界面只展示台账已核实的部分。 */
(function (global) {
  'use strict';
  var U = global.LearningUI, h = UI.h, p = U.p;
  U.examMethodPreview = function (kid) {
    var rows = global.ExamMethods ? ExamMethods.rows(kid).filter(function (m) {
      return m.level === '核心' || m.level === '迁移';
    }) : [];
    if (!rows.length) return null;
    return h('details.lesson-positioning-card', [
      h('summary', { text: '这节课有哪些考法？' }),
      p('先想一想每种问法的第一步。熟悉的可以快读，拿不准的再对照示范。', 'hint'),
      h('ul', rows.map(function (m) {
        var refs = m.examples.map(function (ref) { return ref.replace(/^E/, '例 ').replace('#', ' · 小问 '); });
        return h('li', { text: m.level + ' · ' + m.name + (refs.length ? '（参看' + refs.join('、') + '）' : '（留待补讲）') });
      }))
    ]);
  };
  // 仅在交卷后的结课页提供判据。多考法题列出可能涉及的步骤，不推断具体失分原因。
  U.examMethodRecap = function (kid, responses) {
    if (!global.ExamMethods || !ExamMethods.rows(kid).length) return null;
    var rows = [];
    Object.keys(responses || {}).forEach(function (id) {
      var r = responses[id];
      if (!r || !(r.correct === false || r.hint_used || r.usedHint || r.help_level > 0 || r.hint_level > 0)) return;
      ExamMethods.matching(kid, { id: id }, r).forEach(function (m) {
        if ((m.level === '核心' || m.level === '迁移') && m.first && rows.indexOf(m) < 0) rows.push(m);
      });
    });
    if (!rows.length) return null;
    return U.detail('错题和提示题涉及哪些判断？', rows.map(function (m) {
      return h('div.lesson-positioning-card', [
        h('strong', { text: m.name }), p(m.signal, 'hint'), p(m.first), p(m.boundary, 'hint')
      ]);
    }));
  };
  U.reviewEvidenceSummary = function (rows) {
    if (!rows.length) return null;
    var fresh = 0, seen = 0;
    rows.forEach(function (q) {
      if (q.reviewExposure === 'unseen') fresh++;
      if (q.reviewExposure === 'seen') seen++;
    });
    var unknown = rows.length - fresh - seen;
    return p([fresh && '未见 ' + fresh + ' 道', seen && '熟题 ' + seen + ' 道', unknown && '待核 ' + unknown + ' 道'].filter(Boolean).join(' · '), 'hint');
  };
  U.examMethodPicker = function (r) {
    if (!r || !global.ExamMethods || !/^(paper|topic):/.test(r.id) || !r.knowledge_id) return null;
    var rows = ExamMethods.rows(r.knowledge_id).filter(function (m) { return m.level !== '后置' && m.level !== '待核'; });
    if (!rows.length) return Remediation.pending(r) ? p('这课的考法还没核对，已留给备课时处理。', 'hint') : null;
    var current = ExamMethods.method(r.knowledge_id, r.examMethodId);
    if (!Remediation.pending(r) || (r.active && !r.active.submittedAt)) return current ? p('失分考法 · ' + current.name, 'hint') : null;
    return UI.field('这题卡在哪一步？（可选）', UI.select([{ value: '', label: '还不确定，留给备课核对' }].concat(
      rows.map(function (m) { return { value: m.id, label: m.name }; })
    ), r.examMethodId || '', { 'aria-label': '失分考法', onchange: function () {
      if (U.notify(Remediation.setExamMethod(r.id, this.value))) App.rerender();
    } }));
  };
})(typeof window !== 'undefined' ? window : this);
