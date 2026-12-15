/* Fixed, local spatial figures: known conditions are independent of reference exposure. */
(function (global) {
  'use strict';
  var h = UI.h;
  if (!global.TeachingDiagrams) return;
  function getData() { return global.SOLID_GEOMETRY_FIGURES || null; }
  function image(key) {
    var data = getData();
    if (!data || !data.figures || !Object.prototype.hasOwnProperty.call(data.figures, key)) return null;
    var item = data.figures[key];
    // Only authored relative SVGs are used, never a URL or markup supplied by a caller.
    if (!/^assets\/diagrams\/solid-[A-Za-z0-9_-]+\.svg$/.test(item.asset)) return null;
    // 图随容器宽度缩放并居中：宽屏不再贴左顶格，窄屏也不会被横向截断。
    var img = h('img', { src: item.asset, alt: item.description, width: item.width, height: item.height,
      style: { width: '100%', maxWidth: item.width + 'px', height: 'auto', display: 'block', margin: '0 auto' } });
    var fallback = h('p.hint', { text: item.description });
    img.addEventListener('error', function () { fallback.setAttribute('role', 'status'); fallback.textContent = '图片暂未加载，保留完整文字条件：' + item.description; });
    return h('figure.solid-geometry-figure', { 'data-solid-key': key, 'data-solid-stage': item.stage, style: { margin: '12px 0' } }, [
      h('figcaption', { text: item.title }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': item.title + '，图示随窗口宽度缩放', style: { overflowX: 'auto', maxWidth: '100%' } }, [img]),
      fallback]);
  }
  function findExample(ex) {
    var data = getData();
    var examples = (data && data.examples) || [];
    return ex && examples.find(function (item) { return item.problem === ex.problem; });
  }
  function preview(ex) { var item = findExample(ex); return item && item.given ? image(item.given) : null; }
  function question(q) {
    var data = getData();
    if (!data || !data.figures) return null;
    var questions = data.questions || [];
    var item = q && questions.find(function (item) { return item.question_id === q.id && item.prompt === q.prompt && !(q.context || ''); });
    return item && item.given && data.figures[item.given] && data.figures[item.given].stage === 'given' ? image(item.given) : null;
  }
  var previous = global.TeachingDiagrams.render;
  global.TeachingDiagrams.render = function (v) {
    if (!v || (v.kind !== 'solid-geometry' && v.kind !== 'solid-geometry-gallery')) return previous(v);
    if (v.source !== 'fixed-solid-geometry') return null;
    if (v.kind === 'solid-geometry') return image(v.key);
    var data = getData();
    if (!data || !Array.isArray(data.knowledge_ids) || data.knowledge_ids.indexOf(v.knowledge_id) < 0) return null;
    var examples = data.examples || [];
    return h('div.solid-geometry-gallery', examples.filter(function (item) { return item.knowledge_id === v.knowledge_id && item.solution; }).map(function (item) { return image(item.solution); }));
  };
  global.SolidGeometryDiagrams = { preview: preview, question: question };
})(window);
