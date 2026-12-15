/**
 * tools/tests/dom-mock.cjs — 零外部依赖的共享 Node VM Mock DOM 基座（TD-01）
 *
 * 架构契约：
 * - 所有循环树指针（ownerDocument / parentNode / parentElement / children /
 *   childNodes / firstChild / lastChild / nextSibling / previousSibling /
 *   style / _listeners）一律以 enumerable: false 定义，彻底杜绝 Node v24
 *   assert/strict 失败展开对象时触发循环引用爆内存（见 docs/32 §2.4）。
 */
'use strict';

function splitSelectorPart(simple) {
  const s = String(simple || '').trim();
  if (!s || s === '*') return { tag: null, id: null, classes: [], attrs: [] };
  let rest = s;
  const attrs = [];
  rest = rest.replace(/\[([^\]=]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]/g, (_m, k, v1, v2, v3) => {
    const val = v1 !== undefined ? v1 : (v2 !== undefined ? v2 : (v3 !== undefined ? v3 : null));
    attrs.push({ name: k.trim(), value: val });
    return '';
  });
  let id = null;
  rest = rest.replace(/#([A-Za-z0-9_-]+)/g, (_m, x) => { id = x; return ''; });
  const classes = [];
  rest = rest.replace(/\.([A-Za-z0-9_-]+)/g, (_m, x) => { classes.push(x); return ''; });
  const tag = rest.trim() ? rest.trim().toUpperCase() : null;
  return { tag, id, classes, attrs };
}

function matchesSimple(el, simple) {
  if (!el || el.nodeType !== 1) return false;
  const p = splitSelectorPart(simple);
  if (p.tag && el.tagName !== p.tag) return false;
  if (p.id && el.id !== p.id) return false;
  for (const c of p.classes) {
    if (!el.classList || !el.classList.contains(c)) return false;
  }
  for (const a of p.attrs) {
    if (!el.hasAttribute || !el.hasAttribute(a.name)) return false;
    if (a.value !== null && String(el.getAttribute(a.name)) !== String(a.value)) return false;
  }
  return true;
}

function matchesSelector(el, selector) {
  if (!el || el.nodeType !== 1 || !selector) return false;
  const groups = String(selector).split(',').map(x => x.trim()).filter(Boolean);
  for (const group of groups) {
    const parts = group.split(/\s+/).filter(Boolean);
    if (!parts.length) continue;
    if (!matchesSimple(el, parts[parts.length - 1])) continue;
    let cur = el.parentNode;
    let idx = parts.length - 2;
    while (idx >= 0 && cur) {
      if (cur.nodeType === 1 && matchesSimple(cur, parts[idx])) idx--;
      cur = cur.parentNode;
    }
    if (idx < 0) return true;
  }
  return false;
}

function createTextNode(text, ownerDoc) {
  const node = {
    nodeType: 3,
    nodeName: '#text',
    textContent: String(text == null ? '' : text)
  };
  Object.defineProperties(node, {
    ownerDocument: { value: ownerDoc || null, writable: true, enumerable: false, configurable: true },
    parentNode: { value: null, writable: true, enumerable: false, configurable: true },
    parentElement: {
      get() { return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null; },
      enumerable: false, configurable: true
    },
    isConnected: {
      get() {
        let cur = this;
        while (cur) {
          if (cur === (this.ownerDocument && this.ownerDocument.documentElement)) return true;
          if (cur === (this.ownerDocument && this.ownerDocument.body)) return true;
          cur = cur.parentNode;
        }
        return false;
      },
      enumerable: false, configurable: true
    }
  });
  return node;
}

function createElement(tag, ownerDoc) {
  const attrs = Object.create(null);
  const cls = new Set();
  const childNodes = [];
  const listeners = Object.create(null);
  const styleObj = {};
  let textVal = '';
  let htmlVal = '';

  const el = {
    nodeType: 1,
    tagName: String(tag || 'DIV').toUpperCase(),
    nodeName: String(tag || 'DIV').toUpperCase(),
    dataset: {},
    value: '',
    disabled: false,
    hidden: false,
    checked: false,
    selected: false,
    open: false,
    attributes: attrs,
    get id() { return attrs.id || ''; },
    set id(v) { attrs.id = String(v == null ? '' : v); },
    get className() { return Array.from(cls).join(' '); },
    set className(v) {
      cls.clear();
      String(v || '').split(/\s+/).filter(Boolean).forEach(c => cls.add(c));
    },
    get textContent() {
      if (!childNodes.length) return textVal;
      return childNodes.map(c => c.textContent || '').join('');
    },
    set textContent(v) {
      for (const c of childNodes) c.parentNode = null;
      childNodes.length = 0;
      textVal = String(v == null ? '' : v);
    },
    get innerHTML() { return htmlVal; },
    set innerHTML(v) {
      htmlVal = String(v == null ? '' : v);
      if (htmlVal === '') {
        for (const c of childNodes) c.parentNode = null;
        childNodes.length = 0;
        textVal = '';
      }
    },
    classList: {
      add(...xs) { xs.forEach(x => { if (x) cls.add(String(x)); }); },
      remove(...xs) { xs.forEach(x => { if (x) cls.delete(String(x)); }); },
      toggle(x, force) {
        const k = String(x || '');
        if (!k) return false;
        const on = force === undefined ? !cls.has(k) : !!force;
        if (on) cls.add(k); else cls.delete(k);
        return on;
      },
      contains(x) { return cls.has(String(x || '')); },
      replace(a, b) { if (cls.has(a)) { cls.delete(a); cls.add(b); return true; } return false; }
    },
    setAttribute(k, v) {
      const key = String(k);
      const val = String(v);
      attrs[key] = val;
      if (key === 'class') el.className = val;
      else if (key === 'hidden') el.hidden = true;
      else if (key.startsWith('data-')) {
        const camel = key.slice(5).replace(/-([a-z])/g, (_m, c) => c.toUpperCase());
        el.dataset[camel] = val;
      }
    },
    getAttribute(k) {
      const key = String(k);
      if (key === 'class') return el.className || null;
      return Object.prototype.hasOwnProperty.call(attrs, key) ? attrs[key] : null;
    },
    hasAttribute(k) {
      const key = String(k);
      if (key === 'class') return cls.size > 0;
      return Object.prototype.hasOwnProperty.call(attrs, key);
    },
    removeAttribute(k) {
      const key = String(k);
      delete attrs[key];
      if (key === 'hidden') el.hidden = false;
      else if (key === 'class') cls.clear();
    },
    appendChild(child) {
      if (!child) return child;
      if (child.nodeType === 11) {
        const moved = child.childNodes.slice();
        for (const m of moved) el.appendChild(m);
        return child;
      }
      if (child.parentNode && typeof child.parentNode.removeChild === 'function') {
        child.parentNode.removeChild(child);
      }
      child.parentNode = el;
      child.ownerDocument = el.ownerDocument;
      childNodes.push(child);
      return child;
    },
    insertBefore(child, ref) {
      if (!child) return child;
      if (child.nodeType === 11) {
        const moved = child.childNodes.slice();
        for (const m of moved) el.insertBefore(m, ref);
        return child;
      }
      if (child.parentNode && typeof child.parentNode.removeChild === 'function') {
        child.parentNode.removeChild(child);
      }
      const idx = ref ? childNodes.indexOf(ref) : -1;
      child.parentNode = el;
      child.ownerDocument = el.ownerDocument;
      if (idx < 0) childNodes.push(child);
      else childNodes.splice(idx, 0, child);
      return child;
    },
    prepend(...nodes) {
      const first = childNodes[0] || null;
      for (const n of nodes) {
        const node = typeof n === 'string' ? createTextNode(n, el.ownerDocument) : n;
        el.insertBefore(node, first);
      }
    },
    removeChild(child) {
      const idx = childNodes.indexOf(child);
      if (idx >= 0) {
        childNodes.splice(idx, 1);
        child.parentNode = null;
      }
      return child;
    },
    remove() {
      if (el.parentNode && typeof el.parentNode.removeChild === 'function') {
        el.parentNode.removeChild(el);
      }
    },
    contains(target) {
      let cur = target;
      while (cur) {
        if (cur === el) return true;
        cur = cur.parentNode;
      }
      return false;
    },
    addEventListener(type, fn) {
      if (typeof fn !== 'function') return;
      const list = listeners[type] || (listeners[type] = []);
      if (list.indexOf(fn) < 0) list.push(fn);
    },
    removeEventListener(type, fn) {
      const list = listeners[type];
      if (!list) return;
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    },
    dispatchEvent(ev) {
      const event = ev && typeof ev === 'object' ? ev : {};
      if (event.target === undefined) event.target = el;
      event.currentTarget = el;
      if (event.defaultPrevented === undefined) event.defaultPrevented = false;
      event._stopped = false;
      event._immStopped = false;
      if (typeof event.preventDefault !== 'function') event.preventDefault = function () { this.defaultPrevented = true; };
      if (typeof event.stopPropagation !== 'function') event.stopPropagation = function () { this._stopped = true; };
      if (typeof event.stopImmediatePropagation !== 'function') event.stopImmediatePropagation = function () { this._stopped = true; this._immStopped = true; };
      const list = (listeners[event.type] || []).slice();
      for (const fn of list) {
        fn.call(el, event);
        if (event._immStopped) break;
      }
      return !event.defaultPrevented;
    },
    click() { return el.dispatchEvent({ type: 'click' }); },
    focus() { if (el.ownerDocument) el.ownerDocument.activeElement = el; },
    blur() { if (el.ownerDocument && el.ownerDocument.activeElement === el) el.ownerDocument.activeElement = null; },
    matches(sel) { return matchesSelector(el, sel); },
    closest(sel) {
      let cur = el;
      while (cur && cur.nodeType === 1) {
        if (matchesSelector(cur, sel)) return cur;
        cur = cur.parentNode;
      }
      return null;
    },
    querySelectorAll(sel) {
      const out = [];
      (function walk(node) {
        for (const ch of node.childNodes || []) {
          if (ch.nodeType === 1) {
            if (matchesSelector(ch, sel)) out.push(ch);
            walk(ch);
          }
        }
      })(el);
      return out;
    },
    querySelector(sel) {
      return el.querySelectorAll(sel)[0] || null;
    },
    getBoundingClientRect() {
      return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0 };
    }
  };

  Object.defineProperties(el, {
    ownerDocument: { value: ownerDoc || null, writable: true, enumerable: false, configurable: true },
    parentNode: { value: null, writable: true, enumerable: false, configurable: true },
    parentElement: {
      get() { return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null; },
      enumerable: false, configurable: true
    },
    childNodes: { value: childNodes, writable: false, enumerable: false, configurable: true },
    children: {
      get() { return childNodes.filter(c => c.nodeType === 1); },
      enumerable: false, configurable: true
    },
    firstChild: {
      get() { return childNodes[0] || null; },
      enumerable: false, configurable: true
    },
    lastChild: {
      get() { return childNodes[childNodes.length - 1] || null; },
      enumerable: false, configurable: true
    },
    nextSibling: {
      get() {
        const sibs = this.parentNode && this.parentNode.childNodes;
        if (!sibs) return null;
        const i = sibs.indexOf(this);
        return i >= 0 && i + 1 < sibs.length ? sibs[i + 1] : null;
      },
      enumerable: false, configurable: true
    },
    previousSibling: {
      get() {
        const sibs = this.parentNode && this.parentNode.childNodes;
        if (!sibs) return null;
        const i = sibs.indexOf(this);
        return i > 0 ? sibs[i - 1] : null;
      },
      enumerable: false, configurable: true
    },
    style: { value: styleObj, writable: true, enumerable: false, configurable: true },
    _listeners: { value: listeners, writable: false, enumerable: false, configurable: true },
    isConnected: {
      get() {
        let cur = this;
        const d = this.ownerDocument;
        while (cur) {
          if (d && (cur === d.documentElement || cur === d.body)) return true;
          cur = cur.parentNode;
        }
        return false;
      },
      enumerable: false, configurable: true
    }
  });

  return el;
}

function createDocument() {
  const listeners = Object.create(null);
  const doc = {
    nodeType: 9,
    readyState: 'complete',
    hidden: false,
    visibilityState: 'visible',
    activeElement: null,
    createElement(tag) { return createElement(tag, doc); },
    createElementNS(_ns, tag) { return createElement(tag, doc); },
    createTextNode(text) { return createTextNode(text, doc); },
    createDocumentFragment() {
      const frag = createElement('#document-fragment', doc);
      frag.nodeType = 11;
      return frag;
    },
    getElementById(id) {
      const target = String(id || '');
      if (!target) return null;
      let found = null;
      (function walk(node) {
        if (found) return;
        for (const ch of node.childNodes || []) {
          if (ch.nodeType === 1) {
            if (ch.id === target) { found = ch; return; }
            walk(ch);
          }
        }
      })(doc.documentElement);
      return found;
    },
    querySelector(sel) { return doc.documentElement.querySelector(sel); },
    querySelectorAll(sel) { return doc.documentElement.querySelectorAll(sel); },
    addEventListener(type, fn) {
      if (typeof fn !== 'function') return;
      const list = listeners[type] || (listeners[type] = []);
      if (list.indexOf(fn) < 0) list.push(fn);
    },
    removeEventListener(type, fn) {
      const list = listeners[type];
      if (!list) return;
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    },
    dispatchEvent(ev) {
      const event = ev && typeof ev === 'object' ? ev : {};
      if (event.target === undefined) event.target = doc;
      event.currentTarget = doc;
      if (event.defaultPrevented === undefined) event.defaultPrevented = false;
      event._stopped = false;
      event._immStopped = false;
      if (typeof event.preventDefault !== 'function') event.preventDefault = function () { this.defaultPrevented = true; };
      if (typeof event.stopPropagation !== 'function') event.stopPropagation = function () { this._stopped = true; };
      if (typeof event.stopImmediatePropagation !== 'function') event.stopImmediatePropagation = function () { this._stopped = true; this._immStopped = true; };
      const list = (listeners[event.type] || []).slice();
      for (const fn of list) {
        fn.call(doc, event);
        if (event._immStopped) break;
      }
      return !event.defaultPrevented;
    }
  };
  const html = createElement('html', doc);
  const head = createElement('head', doc);
  const body = createElement('body', doc);
  html.appendChild(head);
  html.appendChild(body);
  doc.documentElement = html;
  doc.head = head;
  doc.body = body;
  Object.defineProperty(doc, '_listeners', { value: listeners, writable: false, enumerable: false, configurable: true });
  return doc;
}

function collectText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (node.nodeType === 3) return node.textContent || '';
  const chs = node.childNodes || node.children || [];
  if (!chs.length) return node.textContent || '';
  return chs.map(collectText).filter(Boolean).join('\n');
}

function findNode(node, pred) {
  if (!node || typeof node !== 'object') return null;
  if (pred(node)) return node;
  const chs = node.childNodes || node.children || [];
  for (const ch of chs) {
    const hit = findNode(ch, pred);
    if (hit) return hit;
  }
  return null;
}

function defineNonEnumerable(target, props) {
  const defs = {};
  for (const k of Object.keys(props || {})) {
    defs[k] = { value: props[k], writable: true, enumerable: false, configurable: true };
  }
  return Object.defineProperties(target, defs);
}

module.exports = {
  createDocument,
  createElement,
  createTextNode,
  collectText,
  findNode,
  defineNonEnumerable
};
