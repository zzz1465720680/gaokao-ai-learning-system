/* Reimplemented after source recovery. Show references only after evidence is saved. */
(function (global) {
  'use strict';
  function bind(panel, record, options) {
    options = options || {};
    if (panel.__referenceBinding) throw new Error('Reference panel is already bound.');
    var summary = Array.from(panel.children).find(function (child) { return child.tagName === 'SUMMARY'; });
    var nodes = Array.from(panel.childNodes).filter(function (node) { return node !== summary && !(node.nodeType === 3 && !node.textContent.trim()); });
    if (!summary || !nodes.length || typeof record !== 'function') throw new Error('Reference panel requires content, a summary and an evidence recorder.');
    var body = options.body;
    if (body && (nodes.length !== 1 || nodes[0] !== body || body.nodeType !== 1)) throw new Error('Explicit reference body must contain all panel content.');
    if (!body && nodes.length === 1 && nodes[0].nodeType === 1) body = nodes[0];
    if (!body) {
      body = document.createElement('div');
      nodes.forEach(function (node) { body.appendChild(node); });
      panel.appendChild(body);
    }
    var status = document.createElement('span');
    status.className = 'reference-save-state'; status.setAttribute('role', 'status'); status.hidden = true;
    summary.appendChild(status);
    var token = 0, inflight = false, failed = false, originalDisplay = body.style.display || '';
    function hide() { body.hidden = true; body.style.display = 'none'; body.setAttribute('aria-hidden', 'true'); }
    function message(text, error) {
      status.textContent = text; status.hidden = !text;
      status.setAttribute('role', error ? 'alert' : 'status');
    }
    function active(mine) { return mine === token && panel.open && panel.isConnected; }
    function start() {
      if (!panel.open || !panel.isConnected || inflight) return;
      var mine = ++token; inflight = true; failed = false; hide();
      message('正在保存参考使用记录…', false);
      Promise.resolve().then(function () {
        if (!active(mine)) return null;
        return record();
      }).then(function (result) {
        if (!active(mine)) return null;
        if (!result || !result.ok) throw new Error(result && (result.reason || result.error) || '参考使用记录未保存');
        if (!global.Store || typeof Store.flush !== 'function') throw new Error('保存功能尚未就绪');
        return Store.flush();
      }).then(function (saved) {
        if (!active(mine)) return;
        if (!saved || !saved.ok || saved.pending) throw new Error(saved && (saved.reason || saved.error) || '记录尚未保存完成，请稍后重试');
        if (options.beforeShow && options.beforeShow() === false) throw new Error('当前内容状态已变化，请重新打开');
        inflight = false; message('', false);
        body.hidden = false; body.style.display = originalDisplay; body.removeAttribute('aria-hidden');
      }).catch(function (error) {
        if (!active(mine)) return;
        inflight = false; failed = true; hide();
        message('暂未展开：' + (error && error.message || '保存失败') + '。可重新打开重试。', true);
        panel.open = false;
      }).then(function () {
        // A completed request must not leave a detached, reusable node stuck.
        // It returns closed; opening after reinsertion records and flushes again.
        if (mine === token && !panel.isConnected) {
          inflight = false; hide(); panel.open = false; token += 1;
          message('参考尚未展开，重新打开即可重试。', false);
        }
      });
    }
    panel.addEventListener('toggle', function () {
      if (!panel.open) {
        token += 1; inflight = false; hide();
        if (!failed) message('', false);
      } else start();
    });
    hide();
    panel.__referenceBinding = { hide: hide };
    Promise.resolve().then(function () { if (panel.open) start(); });
    return panel;
  }
  global.ReferencePanels = { bind: bind };
})(window);
