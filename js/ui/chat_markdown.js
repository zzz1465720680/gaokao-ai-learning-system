/* Local chat presentation only. Raw model HTML is never enabled; only a
   fenced ```svg block is rebuilt through a static allowlist. */
(function (global) {
  'use strict';
  var parser;

  function escaped(source, at) {
    var count = 0;
    while (at > 0 && source.charAt(--at) === '\\') count++;
    return count % 2 === 1;
  }

  function closing(source, marker, from, limit) {
    var at = source.indexOf(marker, from);
    while (at >= 0 && at < limit) {
      if (!escaped(source, at)) return at;
      at = source.indexOf(marker, at + marker.length);
    }
    return -1;
  }

  function inlineMath(state, silent) {
    var at = state.pos, source = state.src, open, close, display = false;
    if (source.slice(at, at + 2) === '\\(') { open = '\\('; close = '\\)'; }
    else if (source.slice(at, at + 2) === '\\[') { open = '\\['; close = '\\]'; display = true; }
    else if (source.slice(at, at + 2) === '$$') { open = close = '$$'; display = true; }
    else if (source.charAt(at) === '$') {
      if (escaped(source, at) || /\s/.test(source.charAt(at + 1)) || /\d/.test(source.charAt(at - 1))) return false;
      open = close = '$';
    } else return false;
    var end = closing(source, close, at + open.length, state.posMax);
    if (end < 0 || end === at + open.length) return false;
    var value = source.slice(at + open.length, end);
    if (open === '$' && (/\s$/.test(value) || /\d/.test(source.charAt(end + 1)) || value.indexOf('\n') >= 0)) return false;
    if (!silent) {
      var token = state.push('chat_math_inline', '', 0);
      token.content = value; token.markup = open;
      token.meta = { display: display, original: source.slice(at, end + close.length) };
    }
    state.pos = end + close.length;
    return true;
  }

  function blockMath(state, startLine, endLine, silent) {
    if (state.sCount[startLine] - state.blkIndent >= 4) return false;
    var start = state.bMarks[startLine] + state.tShift[startLine];
    var first = state.src.slice(start, state.eMarks[startLine]).trim();
    var marker = first.slice(0, 2), close;
    if (marker === '\\[') close = '\\]';
    else if (marker === '$$') close = '$$';
    else return false;
    var finish = -1, line, parts = [];
    for (line = startLine; line < endLine; line++) {
      if (line > startLine && state.sCount[line] < state.blkIndent) return false;
      var from = line === startLine ? start + 2 : state.bMarks[line] + state.tShift[line];
      var found = closing(state.src, close, from, state.eMarks[line]);
      if (found >= 0 && !state.src.slice(found + 2, state.eMarks[line]).trim()) { finish = found; parts.push(state.src.slice(from, found)); break; }
      parts.push(state.src.slice(from, state.eMarks[line]));
    }
    if (finish < 0) return false;
    if (silent) return true;
    var token = state.push('chat_math_block', '', 0);
    token.block = true;
    token.content = parts.join('\n').trim();
    token.meta = { display: true, original: marker + token.content + close };
    token.map = [startLine, line + 1];
    state.line = line + 1;
    return true;
  }

  function math(tokens, index) {
    var token = tokens[index], display = !!token.meta.display;
    var tag = token.block ? 'div' : 'span';
    var cls = display ? 'study-chat-equation' : 'study-chat-math-inline';
    var rendered;
    try {
      if (!global.katex) throw Error('Math renderer unavailable');
      rendered = global.katex.renderToString(token.content, {
        displayMode: display, throwOnError: false, strict: 'ignore', trust: false,
        maxExpand: 500, maxSize: 10, output: 'htmlAndMathml'
      });
    } catch (error) {
      rendered = UI.esc(token.meta.original);
    }
    return '<' + tag + ' class="' + cls + '">' + rendered + '</' + tag + '>' + (token.block ? '\n' : '');
  }

  /* ---------- 静态 SVG 示意图 ----------
     模型给出的 ```svg 代码块只保留白名单内的静态图形元素，脚本、外链、foreignObject、
     style、事件属性与可执行协议一律丢弃；其余原始 HTML 仍然关闭。 */
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var SVG_TAGS = {}, SVG_ATTRS = {};
  ['svg', 'g', 'defs', 'title', 'desc', 'path', 'line', 'rect', 'circle', 'ellipse', 'polygon', 'polyline',
   'text', 'tspan', 'marker', 'linearGradient', 'radialGradient', 'stop', 'clipPath'].forEach(function (name) {
    SVG_TAGS[name.toLowerCase()] = name;
  });
  ['d', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height', 'viewBox',
   'preserveAspectRatio', 'points', 'transform', 'pathLength', 'fill', 'fill-opacity', 'fill-rule',
   'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-linecap',
   'stroke-linejoin', 'stroke-miterlimit', 'opacity', 'paint-order', 'vector-effect',
   'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline',
   'alignment-baseline', 'letter-spacing', 'word-spacing', 'dx', 'dy', 'rotate', 'textLength', 'lengthAdjust',
   'marker-start', 'marker-mid', 'marker-end', 'markerWidth', 'markerHeight', 'markerUnits', 'refX', 'refY',
   'orient', 'overflow', 'gradientUnits', 'gradientTransform', 'spreadMethod', 'fx', 'fy', 'fr',
   'offset', 'stop-color', 'stop-opacity', 'clip-path', 'clip-rule', 'clipPathUnits', 'mask', 'id'
  ].forEach(function (name) { SVG_ATTRS[name.toLowerCase()] = name; });

  function svgValue(name, raw) {
    var value = String(raw == null ? '' : raw);
    if (!value || value.length > 4000 || /[<>]/.test(value)) return null;
    if (/^\s*(?:javascript|vbscript|data)\s*:/i.test(value)) return null;
    if (/(?:expression\s*\(|javascript:|@import)/i.test(value)) return null;
    var pattern = /url\s*\(\s*([^)]*)\)/gi, match;
    while ((match = pattern.exec(value))) {
      if (!/^['"]?#[A-Za-z][\w.:-]*['"]?$/.test(match[1].trim())) return null;
    }
    if (name === 'id' && !/^[A-Za-z][\w.:-]{0,64}$/.test(value)) return null;
    return value;
  }

  function svgCopy(source, depth, counter) {
    if (depth > 24 || counter.count++ > 600) return null;
    var tag = SVG_TAGS[String(source.localName || '').toLowerCase()];
    if (!tag) return null;
    var node;
    try { node = document.createElementNS(SVG_NS, tag); } catch (error) { return null; }
    var attributes = source.attributes || [];
    for (var i = 0; i < attributes.length; i++) {
      var name = SVG_ATTRS[String(attributes[i].name || '').toLowerCase()];
      if (!name) continue;
      var value = svgValue(name, attributes[i].value);
      if (value == null) continue;
      try { node.setAttribute(name, value); } catch (error) { /* 忽略非法属性 */ }
    }
    var children = source.childNodes || [];
    for (var j = 0; j < children.length; j++) {
      var child = children[j];
      if (child.nodeType === 3) {
        if (tag === 'text' || tag === 'tspan' || tag === 'title' || tag === 'desc') {
          node.appendChild(document.createTextNode(String(child.nodeValue || '').slice(0, 2000)));
        }
      } else if (child.nodeType === 1) {
        var copy = svgCopy(child, depth + 1, counter);
        if (copy) node.appendChild(copy);
      }
    }
    return node;
  }

  function svgAttribute(node, name) {
    var attributes = node.attributes || [];
    for (var i = 0; i < attributes.length; i++) {
      if (String(attributes[i].name || '').toLowerCase() === name.toLowerCase()) return attributes[i].value;
    }
    return null;
  }

  function svgFigure(source) {
    if (!global.DOMParser || typeof document === 'undefined') return null;
    var text = String(source == null ? '' : source).trim();
    if (!text || text.length > 40000 || !/^<svg[\s>]/i.test(text)) return null;
    var parsed;
    try { parsed = new global.DOMParser().parseFromString(text, 'image/svg+xml'); } catch (error) { return null; }
    var root = parsed && parsed.documentElement;
    if (!root || String(root.localName || '').toLowerCase() !== 'svg') return null;
    if (parsed.querySelector && parsed.querySelector('parsererror')) return null;
    var box = String(svgAttribute(root, 'viewBox') || '').trim();
    if (!box) {
      var width = Number(svgAttribute(root, 'width')), height = Number(svgAttribute(root, 'height'));
      if (!(width > 0 && height > 0 && width <= 4000 && height <= 4000)) return null;
      box = '0 0 ' + width + ' ' + height;
    }
    var numbers = box.split(/[\s,]+/).map(Number);
    if (numbers.length !== 4 || !numbers.every(function (n) { return Number.isFinite(n); }) || numbers[2] <= 0 || numbers[3] <= 0) return null;
    var counter = { count: 0 }, clean = svgCopy(root, 0, counter);
    if (!clean || counter.count > 600) return null;
    clean.setAttribute('viewBox', numbers.join(' '));
    clean.removeAttribute('width'); clean.removeAttribute('height');
    clean.setAttribute('role', 'img');
    var title = clean.querySelector('title'), label = title && title.textContent ? title.textContent.trim() : '';
    clean.setAttribute('aria-label', (label || 'AI 示意图').slice(0, 200));
    clean.setAttribute('class', 'study-chat-svg');
    return clean;
  }

  function diagrams(node) {
    Array.from(node.querySelectorAll('pre > code')).forEach(function (code) {
      var source = String(code.textContent || '').trim();
      if (!/^<svg[\s>]/i.test(source)) return;
      var language = /(?:^|\s)language-([\w-]+)/.exec(code.getAttribute('class') || '');
      if (language && !/^(?:svg|xml)$/i.test(language[1])) return;
      var svg = svgFigure(source), pre = code.parentNode;
      if (!svg || !pre || !pre.parentNode) return;
      pre.parentNode.replaceChild(UI.h('figure.study-chat-figure', [svg, UI.h('figcaption', {
        text: 'AI 生成的示意图，请先核对图形与题设是否一致。'
      })]), pre);
    });
  }

  function markdown() {
    if (parser) return parser;
    if (typeof global.markdownit !== 'function') return null;
    parser = new global.markdownit({ html: false, linkify: false, typographer: false, breaks: false });
    parser.inline.ruler.before('escape', 'chat_math_inline', inlineMath);
    parser.block.ruler.before('fence', 'chat_math_block', blockMath, { alt: ['paragraph', 'reference', 'blockquote', 'list'] });
    parser.renderer.rules.chat_math_inline = math;
    parser.renderer.rules.chat_math_block = math;
    // Model-provided images remain labels, so rendering cannot make remote requests.
    parser.renderer.rules.image = function (tokens, index) {
      return '<span class="study-chat-image-label">' + UI.esc(tokens[index].content || '图片') + '</span>';
    };
    var validate = parser.validateLink;
    parser.validateLink = function (url) {
      return validate(url) && !/^(?!https?:|mailto:)[a-z][a-z0-9+.-]*:/i.test(url);
    };
    parser.renderer.rules.link_open = function (tokens, index, options, env, renderer) {
      tokens[index].attrSet('target', '_blank');
      tokens[index].attrSet('rel', 'noopener noreferrer');
      return renderer.renderToken(tokens, index, options);
    };
    return parser;
  }

  function render(content) {
    var value = String(content == null ? '' : content);
    var node = UI.h('div.study-chat-text'), md = markdown();
    if (!md) { node.textContent = value; return node; }
    try {
      // HTML-disabled Markdown, trust-disabled KaTeX and the SVG allowlist are the only HTML producers.
      node.innerHTML = md.render(value);
      node.classList.add('study-chat-markdown');
      diagrams(node);
      Array.from(node.querySelectorAll('table')).forEach(function (table) {
        var wrap = UI.h('div.study-chat-table');
        table.parentNode.insertBefore(wrap, table); wrap.appendChild(table);
      });
    } catch (error) {
      UI.clear(node); node.textContent = value;
    }
    return node;
  }

  global.ChatMarkdown = { render: render, svg: svgFigure };
})(window);
