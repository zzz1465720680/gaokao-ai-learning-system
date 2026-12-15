/* Fixed physical figures; known data alone never records reference exposure. */
(function (global) {
  'use strict';
  var h = UI.h;
  if (!global.TeachingDiagrams) return;
  function getData() { return global.PHYSICS_KINEMATICS_FIGURES || null; }
  function image(key, stage) {
    var data = getData();
    if (!data || !data.figures || !Object.prototype.hasOwnProperty.call(data.figures, key)) return null;
    var figures = data.figures, examples = data.examples || [];
    var item = figures[key];
    // A given-stage preview also fails closed on a mixed registered content build.
    var owners = examples.filter(function (r) { return r.given === key || r.solution === key; });
    var pluginFigure = owners.some(function (r) { var g = global.SCIENCE_GUIDES && SCIENCE_GUIDES.guides[r.knowledge_id]; return g && g.reference_examples_contract === 'physics-content-plugin-v1'; });
    if (owners.some(function (r) { var g = global.SCIENCE_GUIDES && SCIENCE_GUIDES.guides[r.knowledge_id]; return g && (g.content_package !== undefined || g.reference_examples_contract === 'physics-content-plugin-v1') && (!global.ContentPackages || !ContentPackages.valid(r.knowledge_id)); })) return null;
    if ((stage && item.stage !== stage) || !/^assets\/diagrams\/physics-kinematics-[A-Za-z0-9_-]+\.svg$/.test(item.asset)) return null;
    // 图随容器宽度缩放并居中：宽屏不再贴左顶格，窄屏也不会被横向截断。
    var img = h('img', { src: item.asset, alt: item.description, width: item.width, height: item.height,
      style: { width: '100%', maxWidth: item.width + 'px', height: 'auto', display: 'block', margin: '0 auto' } });
    var fallback = h('p.hint', { text: item.description });
    img.addEventListener('error', function () { fallback.setAttribute('role', 'status'); fallback.textContent = '图片暂未加载，保留完整文字条件：' + item.description; });
    return h('figure.physics-kinematics-figure' + (pluginFigure ? '.physics-plugin-figure' : ''), { 'data-physics-key': key, 'data-physics-stage': item.stage, style: { margin: '12px 0' } }, [
      h('figcaption', { text: item.title }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': item.title + '，图示随窗口宽度缩放', style: { overflowX: 'auto', maxWidth: '100%' } }, [img]), fallback]);
  }
  function preview(ex) {
    var data = getData();
    var examples = (data && data.examples) || [];
    var item = ex && examples.find(function (row) { return row.problem === ex.problem; });
    return item && item.given ? image(item.given, 'given') : null;
  }
  function question(q) {
    var data = getData();
    var questions = (data && data.questions) || [];
    var item = q && questions.find(function (row) { return row.question_id === q.id && row.prompt === q.prompt && (row.context || '') === (q.context || ''); });
    return item && item.given ? image(item.given, 'given') : null;
  }
  var previous = global.TeachingDiagrams.render;
  global.TeachingDiagrams.render = function (v) {
    if (!v || (v.kind !== 'physics-kinematics' && v.kind !== 'physics-kinematics-gallery')) return previous(v);
    if (v.source !== 'fixed-physics-kinematics') return null;
    if (v.kind === 'physics-kinematics') return image(v.key, 'solution');
    var data = getData();
    if (!data || !Array.isArray(data.new_knowledge_ids) || data.new_knowledge_ids.indexOf(v.knowledge_id) < 0) return null;
    var examples = data.examples || [];
    return h('div.physics-kinematics-gallery', examples.filter(function (item) { return item.knowledge_id === v.knowledge_id && item.solution; }).map(function (item) { return image(item.solution, 'solution'); }));
  };
  global.PhysicsKinematicsDiagrams = { preview: preview, question: question };
})(window);
