/* ==========================================================================
   掌握度星图前端视图（P2.5 任务 7e · 星图 2.0 沉浸指挥台）
   纯 ES5 IIFE，无打包零依赖；严格只读 StarMap / Mastery，不直接改写台账。
   ========================================================================== */
(function (global) {
  'use strict';

  var doc = global.document;
  var win = global;
  var SVG_NS = 'http://www.w3.org/2000/svg';

  /* 与 @css-author 对齐的学科配色与简称 */
  var SUBJ_META = {
    english: { name: '英语', short: '英', color: '#f59e42' },
    math: { name: '数学', short: '数', color: '#8b5cf6' },
    physics: { name: '物理', short: '物', color: '#22d3ee' },
    chemistry: { name: '化学', short: '化', color: '#34d399' },
    biology: { name: '生物', short: '生', color: '#f472b6' },
    chinese: { name: '语文', short: '语', color: '#fb7185' }
  };

  var STATE_INFO = {
    lit: { label: '已点亮', color: '#ffd98a' },
    glimmer: { label: '微光', color: '#8fc7ff' },
    dark: { label: '未点亮', color: '#6b7e9d' },
    dormant: { label: '待建设', color: '#475569' }
  };

  var DEFAULT_SUBJECTS = ['english', 'math', 'physics', 'chemistry', 'biology'];

  function subjectList() {
    if (global.StarMap && StarMap.SUBJECTS && StarMap.SUBJECTS.length) {
      return StarMap.SUBJECTS;
    }
    var list = DEFAULT_SUBJECTS.slice();
    if (global.Subjects && Subjects.registry && Subjects.registry.chinese && Subjects.registry.chinese.enabled) {
      list.push('chinese');
    }
    return list;
  }

  function subjMeta(sid) {
    var reg = (global.Subjects && Subjects.registry && Subjects.registry[sid]) || {};
    var m = SUBJ_META[sid] || {};
    return {
      name: m.name || reg.name || sid,
      short: m.short || (reg.name ? reg.name.charAt(0) : sid.charAt(0)),
      color: m.color || '#8fc7ff'
    };
  }

  function reducedMotion() {
    return !!(win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  var raf = win.requestAnimationFrame
    ? function (fn) { return win.requestAnimationFrame(fn); }
    : function (fn) { return win.setTimeout(fn, 16); };

  var caf = win.cancelAnimationFrame
    ? function (id) { win.cancelAnimationFrame(id); }
    : function (id) { win.clearTimeout(id); };

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function hashStr(str) {
    var h = 2166136261;
    var s = String(str || '');
    var i;
    for (i = 0; i < s.length; i += 1) {
      h ^= s.charCodeAt(i);
      h = (h + (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24)) >>> 0;
    }
    return h >>> 0;
  }

  function h(tag, attrs, children) {
    return global.UI.h(tag, attrs, children);
  }

  function clearEl(el) {
    if (el) global.UI.clear(el);
  }

  function svgEl(tag, attrs, children) {
    var el = doc.createElementNS(SVG_NS, tag);
    var k, i;
    if (attrs) {
      for (k in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, k) && attrs[k] != null) {
          el.setAttribute(k, String(attrs[k]));
        }
      }
    }
    if (children && children.length) {
      for (i = 0; i < children.length; i += 1) {
        if (children[i]) el.appendChild(children[i]);
      }
    }
    return el;
  }

  /* ======================================================================
     状态容器（模块单例）
     ====================================================================== */
  var M = {
    subject: 'physics',
    root: null,
    cmdbar: null,
    cmdSubjWrap: null,
    searchWrap: null,
    searchInput: null,
    searchClearBtn: null,
    searchKbdEl: null,
    searchPop: null,
    searchText: '',
    searchItems: [],
    searchIdx: -1,
    searchOpen: false,

    stage: null,
    canvas: null,
    ctx: null,
    tip: null,
    hud: null,
    toolsEl: null,
    legend: null,
    cornerBr: null,
    minimapWrap: null,
    minimap: null,
    mctx: null,
    minimapOpen: true,
    minimapUserSet: false,
    minimapBox: null,
    zoomBar: null,
    zoomPctEl: null,
    popover: null,
    popoverMode: '',
    mobileBar: null,
    bannerEl: null,

    panel: null,
    drawerHandle: null,
    panelTabs: null,
    panelBody: null,
    panelFoot: null,

    tab: 'next',
    prevTab: 'next',
    chSort: 'order',
    showAllNear: false,
    drawerOpen: false,

    selected: '',
    hover: '',
    hoverCluster: '',
    chipAnchorKid: '',
    activeChapterId: '',
    filterStates: {},
    labels: false,
    graphMode: false,
    userFocused: false,
    kgExpand: {},
    kgLegend: null,
    isFullscreen: false,

    view: null,
    infoMap: {},
    orderIdx: {},
    nextMap: {},
    prevMap: {},
    clusterMap: {},
    adjPrereq: {},
    adjUnlock: {},
    adjRelated: {},
    starsArr: [],
    clusterLabelBoxes: [],
    dataVer: 0,
    labelCacheKey: '',
    labelCandidates: null,
    tipKid: '',
    dirty: false,

    w: 0,
    h: 0,
    dpr: 1,
    cam: { x: 0, y: 0, s: 1, tx: 0, ty: 0, ts: 1, fit: 1, fitted: false },
    bg: null,
    bgStars: [],
    parts: [],
    rings: [],
    shocks: [],
    cel: null,
    queue: [],
    celTimer: 0,
    attachTimer: 0,
    fsTimer: 0,
    rafId: 0,
    ro: null,
    bound: [],

    dragging: false,
    dragMoved: false,
    dragStartX: 0,
    dragStartY: 0,
    dragCamX: 0,
    dragCamY: 0,
    minimapDragging: false,
    lastClickAt: 0,
    lastClickKid: '',
    lastClickCluster: '',
    lastTapSoundAt: 0,
    audio: null
  };

  /* 统一事件注册与释放 */
  function bind(el, ev, fn, opt) {
    if (!el || !el.addEventListener) return;
    el.addEventListener(ev, fn, opt || false);
    M.bound.push([el, ev, fn, opt || false]);
  }

  function unbindAll() {
    var i, item;
    for (i = 0; i < M.bound.length; i += 1) {
      item = M.bound[i];
      try { item[0].removeEventListener(item[1], item[2], item[3]); } catch (e) {}
    }
    M.bound = [];
  }

  /* ======================================================================
     数据工具：计数、排序、索引、日期格式化
     ====================================================================== */
  function getSubjectCounts(sid) {
    if (global.StarMap && StarMap.counts) {
      return StarMap.counts(sid) || {
        active: 0, lit: 0, glimmer: 0, dark: 0, dormant: 0, chaptersComplete: 0, chaptersActive: 0
      };
    }
    return { active: 0, lit: 0, glimmer: 0, dark: 0, dormant: 0, chaptersComplete: 0, chaptersActive: 0 };
  }

  function countTodayLit(sid) {
    var celebrated = (global.Store && Store.get && Store.get().starMap && Store.get().starMap.celebrated) || {};
    var now = new Date();
    var y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
    var cnt = 0, kid, rec, dt;
    for (kid in celebrated) {
      if (!Object.prototype.hasOwnProperty.call(celebrated, kid)) continue;
      rec = celebrated[kid];
      if (!rec || rec.subject !== sid || !rec.at) continue;
      dt = new Date(rec.at);
      if (!isNaN(dt.getTime()) && dt.getFullYear() === y && dt.getMonth() === m && dt.getDate() === d) {
        cnt += 1;
      }
    }
    return cnt;
  }

  function fmtDate(iso) {
    if (!iso) return '暂无';
    var dt = new Date(iso);
    if (isNaN(dt.getTime())) return String(iso).slice(0, 16);
    var mm = String(dt.getMonth() + 1);
    var dd = String(dt.getDate());
    var hh = String(dt.getHours());
    var mi = String(dt.getMinutes());
    if (mm.length < 2) mm = '0' + mm;
    if (dd.length < 2) dd = '0' + dd;
    if (hh.length < 2) hh = '0' + hh;
    if (mi.length < 2) mi = '0' + mi;
    return dt.getFullYear() + '-' + mm + '-' + dd + ' ' + hh + ':' + mi;
  }

  function consumePendingKids(sid) {
    if (!global.StarMap || !StarMap.consumePending) return [];
    var res = StarMap.consumePending(sid);
    if (!res) return [];
    var arr = Array.isArray(res) ? res : (res.items || []);
    var kids = [], i, item;
    for (i = 0; i < arr.length; i += 1) {
      item = arr[i];
      if (typeof item === 'string') kids.push(item);
      else if (item && item.kid) kids.push(item.kid);
    }
    kids._total = typeof res.total === 'number' ? res.total : kids.length;
    return kids;
  }

  function enqueueOrCelebrate(kids) {
    if (!kids || !kids.length) return;
    var valid = [], i;
    for (i = 0; i < kids.length; i += 1) {
      if (M.infoMap[kids[i]]) valid.push(kids[i]);
    }
    if (!valid.length) return;
    if (typeof kids._total === 'number') valid._total = kids._total;
    if (!M.cel) {
      startCelebration(valid, false);
      return;
    }
    M.cel.queue._replay = false;
    for (i = 0; i < valid.length; i += 1) {
      if (M.cel.queue.indexOf(valid[i]) < 0) M.cel.queue.push(valid[i]);
    }
  }

  function buildSubjectIndexes() {
    M.dataVer = (M.dataVer || 0) + 1;
    M.labelCacheKey = '';
    M.labelCandidates = null;
    M.tipKid = '';
    M.infoMap = {};
    M.orderIdx = {};
    M.nextMap = {};
    M.prevMap = {};
    M.clusterMap = {};
    M.adjPrereq = {};
    M.adjUnlock = {};
    M.adjRelated = {};
    M.starsArr = [];
    if (!M.view) return;
    var lay = M.view.layout || { clusters: [], stars: {}, edges: [] };
    var idx = 0, i, j, k;
    for (i = 0; i < (lay.clusters || []).length; i += 1) {
      M.clusterMap[lay.clusters[i].id] = lay.clusters[i];
    }
    var chapters = M.view.chapters || [];
    for (i = 0; i < chapters.length; i += 1) {
      var ch = chapters[i];
      var chList = [];
      for (j = 0; j < (ch.sections || []).length; j += 1) {
        var sec = ch.sections[j];
        for (k = 0; k < (sec.stars || []).length; k += 1) {
          var s = sec.stars[k];
          var layStar = lay.stars && lay.stars[s.kid];
          /* subjectView().chapters[].sections[].stars[] 不带章/节标题，在此从章/节或 layout 补齐 */
          s.chapterId = s.chapterId || ch.id || (layStar && layStar.chapterId) || '';
          s.chapterTitle = s.chapterTitle || ch.title || (layStar && layStar.chapterTitle) || '';
          s.sectionTitle = s.sectionTitle || sec.title || (layStar && layStar.sectionTitle) || '';
          M.infoMap[s.kid] = s;
          M.orderIdx[s.kid] = idx;
          idx += 1;
          chList.push(s.kid);
          if (layStar) {
            M.starsArr.push({ info: s, pos: layStar });
          }
        }
      }
      for (j = 0; j < chList.length; j += 1) {
        var curKid = chList[j];
        M.prevMap[curKid] = chList[(j - 1 + chList.length) % chList.length];
        M.nextMap[curKid] = chList[(j + 1) % chList.length];
      }
    }

    /* 预构建 O(1) 知识图谱邻接表（与 StarMap.relations 同源语义一致，供 60fps Canvas 与 Tooltip 快速读取） */
    var preSeen = {}, relSeen = {};
    function pushPre(fromK, toK, isPrimary, isCross) {
      if (!fromK || !toK || fromK === toK) return;
      var pk = fromK + '->' + toK;
      if (preSeen[pk]) return;
      preSeen[pk] = true;
      (M.adjPrereq[toK] || (M.adjPrereq[toK] = [])).push({
        kid: fromK, primary: !!isPrimary, crossChapter: !!isCross
      });
      (M.adjUnlock[fromK] || (M.adjUnlock[fromK] = [])).push({
        kid: toK, primary: !!isPrimary, crossChapter: !!isCross
      });
    }
    function pushRel(aK, bK, isCross) {
      if (!aK || !bK || aK === bK) return;
      var uk = aK < bK ? (aK + '|' + bK) : (bK + '|' + aK);
      if (relSeen[uk]) return;
      relSeen[uk] = true;
      (M.adjRelated[aK] || (M.adjRelated[aK] = [])).push({
        kid: bK, crossChapter: !!isCross
      });
      (M.adjRelated[bK] || (M.adjRelated[bK] = [])).push({
        kid: aK, crossChapter: !!isCross
      });
    }
    var edges = lay.edges || [];
    for (i = 0; i < edges.length; i += 1) {
      var ed = edges[i];
      if (ed && ed.kind === 'prereq') {
        pushPre(ed.from || ed.a, ed.to || ed.b, ed.primary, false);
      }
    }
    var crossEdges = lay.crossChapterEdges || [];
    for (i = 0; i < crossEdges.length; i += 1) {
      var ce = crossEdges[i];
      if (!ce) continue;
      if (ce.kind === 'prereq') {
        pushPre(ce.from || ce.a, ce.to || ce.b, false, true);
      } else if (ce.kind === 'related') {
        pushRel(ce.a, ce.b, true);
      }
    }
    var relEdges = lay.relatedEdges || [];
    for (i = 0; i < relEdges.length; i += 1) {
      var re = relEdges[i];
      if (re) pushRel(re.a, re.b, false);
    }
    function sortAdjMap(mapObj) {
      var kId;
      for (kId in mapObj) {
        if (!Object.prototype.hasOwnProperty.call(mapObj, kId)) continue;
        mapObj[kId].sort(function (x, y) {
          if (x.crossChapter !== y.crossChapter) return x.crossChapter ? 1 : -1;
          return (M.orderIdx[x.kid] || 0) - (M.orderIdx[y.kid] || 0);
        });
      }
    }
    sortAdjMap(M.adjPrereq);
    sortAdjMap(M.adjUnlock);
    sortAdjMap(M.adjRelated);
  }

  function loadSubjectData(sid) {
    M.subject = sid || M.subject || 'physics';
    M.view = global.StarMap ? StarMap.subjectView(M.subject) : null;
    buildSubjectIndexes();
    if (!M.selected || !M.infoMap[M.selected]) {
      var targets = collectTargets();
      var defStar = targets.hero || targets.firstActive;
      M.selected = defStar ? defStar.kid : '';
      if (M.tab === 'detail') M.tab = 'next';
    }
    if (!M.minimapUserSet && M.view && M.view.layout) {
      M.minimapOpen = (M.view.layout.clusters || []).length >= 8;
    }
  }

  /* 严格遵循设计规范的微光星与未点亮星排序 */
  function sortGlimmerStars(list) {
    var out = list.slice();
    out.sort(function (a, b) {
      var da = a.samples < 2 ? (2 - a.samples) : 99;
      var db = b.samples < 2 ? (2 - b.samples) : 99;
      if (da !== db) return da - db;
      var aa = a.accuracy == null ? -1 : a.accuracy;
      var ab = b.accuracy == null ? -1 : b.accuracy;
      if (aa !== ab) return ab - aa;
      return (M.orderIdx[a.kid] || 0) - (M.orderIdx[b.kid] || 0);
    });
    return out;
  }

  function sortDarkStars(list) {
    var out = list.slice();
    out.sort(function (a, b) {
      return (M.orderIdx[a.kid] || 0) - (M.orderIdx[b.kid] || 0);
    });
    return out;
  }

  function collectTargets() {
    var glimmer = [], dark = [], lit = [], firstActive = null;
    var i, s;
    for (i = 0; i < M.starsArr.length; i += 1) {
      s = M.starsArr[i].info;
      if (s.active && !firstActive) firstActive = s;
      if (s.state === 'glimmer') glimmer.push(s);
      else if (s.state === 'dark') dark.push(s);
      else if (s.state === 'lit') lit.push(s);
    }
    glimmer = sortGlimmerStars(glimmer);
    dark = sortDarkStars(dark);
    var hero = glimmer[0] || dark[0] || null;
    return { glimmer: glimmer, dark: dark, lit: lit, hero: hero, firstActive: firstActive };
  }

  function hasActiveFilter() {
    var k;
    for (k in M.filterStates) {
      if (Object.prototype.hasOwnProperty.call(M.filterStates, k) && M.filterStates[k]) return true;
    }
    return false;
  }

  function isStarMatchFilter(info) {
    if (!hasActiveFilter()) return true;
    return !!(info && M.filterStates[info.state]);
  }

  function openCourse(infoOrKid) {
    var kid = typeof infoOrKid === 'string' ? infoOrKid : (infoOrKid && infoOrKid.kid);
    var sid = (typeof infoOrKid === 'object' && infoOrKid && infoOrKid.subject) || M.subject;
    if (!kid || !global.LearningUI || !LearningUI.openCourse) return;
    detach();
    LearningUI.openCourse(sid, kid);
  }

  /* ======================================================================
     SVG 进度环构造（使用 createElementNS，防止 HTML 解析器失灵）
     ====================================================================== */
  function makeMiniRing(lit, active, color) {
    var r = 5.5;
    var c = 2 * Math.PI * r;
    var ratio = active > 0 ? clamp(lit / active, 0, 1) : 0;
    var off = c * (1 - ratio);
    return svgEl('svg', {
      'class': 'star-tab-ring',
      viewBox: '0 0 16 16',
      width: 16,
      height: 16,
      'aria-hidden': 'true'
    }, [
      svgEl('circle', {
        cx: 8, cy: 8, r: r, fill: 'none',
        stroke: 'rgba(143,199,255,0.2)', 'stroke-width': 2
      }),
      svgEl('circle', {
        cx: 8, cy: 8, r: r, fill: 'none',
        stroke: color || '#8fc7ff', 'stroke-width': 2,
        'stroke-linecap': 'round',
        'stroke-dasharray': c.toFixed(2),
        'stroke-dashoffset': off.toFixed(2),
        transform: 'rotate(-90 8 8)'
      })
    ]);
  }

  function makeHudRingSvg(lit, active) {
    var r = 22;
    var c = 2 * Math.PI * r;
    var ratio = active > 0 ? clamp(lit / active, 0, 1) : 0;
    var off = c * (1 - ratio);
    var grad = svgEl('linearGradient', { id: 'starHudRingGrad', x1: '0%', y1: '0%', x2: '100%', y2: '100%' }, [
      svgEl('stop', { offset: '0%', 'stop-color': '#ffe8a3' }),
      svgEl('stop', { offset: '100%', 'stop-color': '#f4b942' })
    ]);
    return svgEl('svg', {
      viewBox: '0 0 54 54',
      width: 54,
      height: 54,
      'aria-hidden': 'true'
    }, [
      svgEl('defs', {}, [grad]),
      svgEl('circle', {
        cx: 27, cy: 27, r: r, fill: 'none',
        stroke: 'rgba(143,199,255,0.16)', 'stroke-width': 4
      }),
      svgEl('circle', {
        cx: 27, cy: 27, r: r, fill: 'none',
        stroke: 'url(#starHudRingGrad)', 'stroke-width': 4,
        'stroke-linecap': 'round',
        'stroke-dasharray': c.toFixed(2),
        'stroke-dashoffset': off.toFixed(2),
        transform: 'rotate(-90 27 27)'
      })
    ]);
  }

  /* ======================================================================
     顶部命令条 StarMapView.renderCommandBar(opts) —— 星图与列表视图复用
     ====================================================================== */
  function highlightTextNodes(text, query) {
    var str = String(text || '');
    var q = String(query || '').trim();
    if (!q) return [doc.createTextNode(str)];
    var low = str.toLowerCase();
    var qLow = q.toLowerCase();
    var idx = low.indexOf(qLow);
    if (idx < 0) return [doc.createTextNode(str)];
    var out = [];
    var pos = 0;
    while (idx >= 0) {
      if (idx > pos) out.push(doc.createTextNode(str.slice(pos, idx)));
      out.push(h('mark.star-hl', str.slice(idx, idx + q.length)));
      pos = idx + q.length;
      idx = low.indexOf(qLow, pos);
    }
    if (pos < str.length) out.push(doc.createTextNode(str.slice(pos)));
    return out;
  }

  function buildSearchResults(query) {
    var q = String(query || '').trim().toLowerCase();
    var lay = (M.view && M.view.layout) || { clusters: [], stars: {} };
    var starsOut = [];
    var chaptersOut = [];
    var i, item;

    if (!q) {
      var targets = collectTargets();
      var quick = targets.glimmer.slice(0, 3).concat(targets.dark.slice(0, 2));
      for (i = 0; i < quick.length; i += 1) {
        starsOut.push({ kind: 'star', info: quick[i], group: '推荐优先' });
      }
      for (i = 0; i < (lay.clusters || []).length && chaptersOut.length < 3; i += 1) {
        chaptersOut.push({ kind: 'cluster', cluster: lay.clusters[i], group: '快速定位星座' });
      }
      return starsOut.concat(chaptersOut).slice(0, 8);
    }

    for (i = 0; i < M.starsArr.length; i += 1) {
      item = M.starsArr[i].info;
      if (String(item.title || '').toLowerCase().indexOf(q) >= 0 ||
          String(item.kid || '').toLowerCase().indexOf(q) >= 0 ||
          String(item.chapterTitle || '').toLowerCase().indexOf(q) >= 0) {
        starsOut.push({ kind: 'star', info: item, group: '知识点' });
      }
    }
    for (i = 0; i < (lay.clusters || []).length; i += 1) {
      var cl = lay.clusters[i];
      if (String(cl.title || '').toLowerCase().indexOf(q) >= 0) {
        chaptersOut.push({ kind: 'cluster', cluster: cl, group: '星座（章）' });
      }
    }
    var combined = starsOut.slice(0, 6).concat(chaptersOut.slice(0, 2));
    if (combined.length < 8) {
      combined = starsOut.slice(0, 8 - chaptersOut.length).concat(chaptersOut).slice(0, 8);
    }
    return combined;
  }

  function populateSearchResultsInto(popEl, query, activeIdx, onPick) {
    clearEl(popEl);
    var results = buildSearchResults(query);
    if (!results.length) {
      popEl.appendChild(h('div.star-search-foot', '未找到匹配的知识点或星座'));
      return results;
    }

    var lastGroup = '';
    var i, entry;
    for (i = 0; i < results.length; i += 1) {
      entry = results[i];
      if (entry.group !== lastGroup) {
        lastGroup = entry.group;
        popEl.appendChild(h('div.star-search-group', lastGroup));
      }
      (function (idx, item) {
        var isActive = idx === activeIdx;
        var btn = h('button.star-search-item' + (isActive ? '.active' : ''), {
          type: 'button',
          role: 'option',
          'aria-selected': isActive ? 'true' : 'false',
          onMouseDown: function (e) { e.preventDefault(); },
          onClick: function () { onPick(item); }
        });
        if (item.kind === 'star') {
          var s = item.info;
          var stTxt = STATE_INFO[s.state] ? STATE_INFO[s.state].label : s.state;
          var subMeta = [s.kid, s.chapterTitle, stTxt].filter(Boolean).join(' · ');
          btn.appendChild(h('span.star-dot.' + s.state));
          btn.appendChild(h('div', [
            h('div', { style: 'font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' },
              highlightTextNodes(s.title, query)),
            h('div', { style: 'font-size:11px;color:var(--text-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap' },
              highlightTextNodes(subMeta, query))
          ]));
        } else {
          var cl = item.cluster;
          btn.appendChild(h('span', { style: 'color:var(--star-gold-deep);font-weight:700' }, '✦'));
          btn.appendChild(h('div', [
            h('div', { style: 'font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' },
              highlightTextNodes(cl.title, query)),
            h('div', { style: 'font-size:11px;color:var(--text-3)' },
              (cl.activeKids ? cl.activeKids.length : 0) + ' 颗活跃星')
          ]));
        }
        popEl.appendChild(btn);
      })(i, entry);
    }
    popEl.appendChild(h('div.star-search-foot', [
      h('span', '↑↓ 选择 · Enter 定位'),
      h('span', 'Esc 关闭')
    ]));
    return results;
  }

  function renderSearchPopContent() {
    if (!M.searchPop) return;
    if (!M.searchOpen) {
      clearEl(M.searchPop);
      M.searchPop.hidden = true;
      return;
    }
    var results = buildSearchResults(M.searchText || '');
    if (M.searchIdx >= results.length) M.searchIdx = results.length - 1;
    if (M.searchIdx < 0 && results.length) M.searchIdx = 0;
    M.searchPop.hidden = false;
    M.searchItems = populateSearchResultsInto(M.searchPop, M.searchText || '', M.searchIdx, activateSearchEntry);
  }

  function activateSearchEntry(entry) {
    if (!entry) return;
    closeSearchPop();
    if (M.popoverMode === 'search') togglePopover('');
    if (M.searchInput) M.searchInput.blur();
    if (entry.kind === 'star' && entry.info) {
      selectStar(entry.info.kid, { focusMode: 'zoom', switchTab: true, playTap: true });
    } else if (entry.kind === 'cluster' && entry.cluster) {
      M.activeChapterId = entry.cluster.id;
      flyToCluster(entry.cluster.id, true);
      if (M.tab === 'chapters') renderPanelBody();
    }
  }

  function closeSearchPop() {
    M.searchOpen = false;
    M.searchIdx = -1;
    if (M.searchPop) M.searchPop.hidden = true;
  }

  function syncSearchClearUi(clearBtn, kbdEl, text) {
    var has = !!String(text || '').length;
    if (clearBtn) clearBtn.style.display = has ? '' : 'none';
    if (kbdEl) kbdEl.style.display = has ? 'none' : '';
  }

  function buildSubjectTabsInto(segWrap, activeSubj, onSubject) {
    clearEl(segWrap);
    var subs = subjectList();
    var i;
    for (i = 0; i < subs.length; i += 1) {
      (function (sid) {
        var meta = subjMeta(sid);
        var c = getSubjectCounts(sid);
        var isAct = sid === activeSubj;
        var tab = h('button.star-tab' + (isAct ? '.active' : ''), {
          type: 'button',
          role: 'tab',
          'aria-selected': isAct ? 'true' : 'false',
          dataset: { subject: sid },
          style: '--subj-color:' + meta.color,
          title: meta.name + '（已点亮 ' + c.lit + ' / ' + c.active + '）',
          onClick: function () {
            if (typeof onSubject === 'function') onSubject(sid);
          }
        }, [
          makeMiniRing(c.lit, c.active, meta.color),
          h('span.star-tab-name', meta.name),
          h('span.star-tab-count', c.lit + '/' + c.active)
        ]);
        segWrap.appendChild(tab);
      })(subs[i]);
    }
  }

  function renderCommandBar(opts) {
    var cfg = opts || {};
    var view = cfg.view === 'list' ? 'list' : 'star';
    var activeSubj = cfg.subject || M.subject || 'physics';
    var showPop = cfg.showSearchPop !== false && view === 'star';
    var initialText = cfg.searchText != null ? String(cfg.searchText) : '';

    var bar = h('header.star-cmdbar');

    var backBtn = h('button.btn.star-back-btn', {
      type: 'button',
      onClick: function () {
        detach();
        if (global.App && App.go) App.go('records');
      }
    }, '‹ 学习记录');
    bar.appendChild(backBtn);

    var segSubj = h('div.star-seg-subj', { role: 'tablist', 'aria-label': '学科星域' });
    buildSubjectTabsInto(segSubj, activeSubj, function (sid) {
      if (typeof cfg.onSubject === 'function') cfg.onSubject(sid);
      else if (sid !== M.subject) switchSubject(sid);
    });
    bar.appendChild(segSubj);

    var searchKbd = h('kbd.star-kbd', { style: initialText ? 'display:none' : '' }, '/');
    var searchClearBtn, searchInput;
    searchClearBtn = h('button.star-search-clear', {
      type: 'button',
      title: '清空搜索',
      'aria-label': '清空搜索',
      style: initialText ? '' : 'display:none',
      onClick: function () {
        searchInput.value = '';
        syncSearchClearUi(searchClearBtn, searchKbd, '');
        if (showPop) {
          M.searchText = '';
          M.searchOpen = true;
          M.searchIdx = 0;
          renderSearchPopContent();
        }
        if (typeof cfg.onSearch === 'function') cfg.onSearch('');
        searchInput.focus();
      }
    }, '×');
    searchInput = h('input.star-search-input', {
      type: 'text',
      value: initialText,
      placeholder: '搜索知识点 / 编号，回车定位',
      autocomplete: 'off',
      spellcheck: 'false',
      'aria-label': '搜索知识点或编号',
      onInput: function () {
        var val = searchInput.value;
        syncSearchClearUi(searchClearBtn, searchKbd, val);
        if (showPop) {
          M.searchText = val;
          M.searchOpen = true;
          M.searchIdx = 0;
          renderSearchPopContent();
        }
        if (typeof cfg.onSearch === 'function') cfg.onSearch(val);
      },
      onFocus: function () {
        if (showPop) {
          M.searchOpen = true;
          M.searchIdx = 0;
          renderSearchPopContent();
        }
      },
      onKeyDown: function (e) {
        if (e.key === 'Escape') {
          if (showPop && M.searchOpen) {
            e.preventDefault();
            closeSearchPop();
          }
          searchInput.blur();
          return;
        }
        if (!showPop) {
          if (e.key === 'Enter' && typeof cfg.onEnterSearch === 'function') {
            e.preventDefault();
            cfg.onEnterSearch(searchInput.value);
          }
          return;
        }
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (!M.searchOpen) {
            M.searchOpen = true;
            renderSearchPopContent();
          } else if (M.searchItems.length) {
            M.searchIdx = (M.searchIdx + 1) % M.searchItems.length;
            renderSearchPopContent();
          }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (M.searchOpen && M.searchItems.length) {
            M.searchIdx = (M.searchIdx - 1 + M.searchItems.length) % M.searchItems.length;
            renderSearchPopContent();
          }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (M.searchItems.length && M.searchIdx >= 0 && M.searchItems[M.searchIdx]) {
            activateSearchEntry(M.searchItems[M.searchIdx]);
          } else if (typeof cfg.onEnterSearch === 'function') {
            cfg.onEnterSearch(searchInput.value);
          } else {
            var firstRes = buildSearchResults(searchInput.value)[0];
            if (firstRes) activateSearchEntry(firstRes);
          }
        }
      }
    });
    var searchWrap = h('div.star-search-wrap', [
      h('span.star-search-ico', { 'aria-hidden': 'true' }, '⌕'),
      searchInput,
      searchKbd,
      searchClearBtn
    ]);
    var searchPop = null;
    if (showPop) {
      searchPop = h('div.star-search-pop', { role: 'listbox', hidden: true });
      searchWrap.appendChild(searchPop);
    }

    bar.appendChild(searchWrap);

    var viewSwitch = h('div.star-view-switch', { role: 'group', 'aria-label': '切换视图' }, [
      h('button.star-view-btn' + (view === 'star' ? '.active' : ''), {
        type: 'button',
        onClick: function () {
          if (view === 'star') return;
          if (typeof cfg.onToggleView === 'function') cfg.onToggleView('star');
          else toggleMainView('star');
        }
      }, '✦ 星图'),
      h('button.star-view-btn' + (view === 'list' ? '.active' : ''), {
        type: 'button',
        onClick: function () {
          if (view === 'list') return;
          if (typeof cfg.onToggleView === 'function') cfg.onToggleView('list');
          else toggleMainView('list');
        }
      }, '☰ 列表')
    ]);
    bar.appendChild(viewSwitch);

    if (showPop) {
      M.cmdSubjWrap = segSubj;
      M.searchWrap = searchWrap;
      M.searchInput = searchInput;
      M.searchClearBtn = searchClearBtn;
      M.searchKbdEl = searchKbd;
      M.searchPop = searchPop;
    }
    bar._refreshSubjects = function (nextSubj) {
      buildSubjectTabsInto(segSubj, nextSubj || activeSubj, function (sid) {
        if (typeof cfg.onSubject === 'function') cfg.onSubject(sid);
        else if (sid !== M.subject) switchSubject(sid);
      });
    };
    return bar;
  }

  function toggleMainView(targetView) {
    if (!global.Store || !Store.get) return;
    var ui = Store.get().ui;
    ui.masteryView = targetView === 'list' ? 'list' : 'star';
    if (ui.masteryView === 'list') detach();
    Store.save();
    if (global.App && App.rerender) App.rerender();
  }

  /* ======================================================================
     WebAudio 音效（安全兜底，遵守 StarMap.prefs().sound）
     ====================================================================== */
  function ensureAudio() {
    if (!global.StarMap || !StarMap.prefs().sound) return null;
    if (!M.audio) {
      var AC = win.AudioContext || win.webkitAudioContext;
      if (!AC) return null;
      try { M.audio = new AC(); } catch (e) { return null; }
    }
    if (M.audio && M.audio.state === 'suspended' && M.audio.resume) {
      try { M.audio.resume(); } catch (e2) {}
    }
    return M.audio;
  }

  function playTapSound() {
    var now = Date.now();
    if (now - M.lastTapSoundAt < 90) return;
    M.lastTapSoundAt = now;
    var ctx = ensureAudio();
    if (!ctx) return;
    try {
      var t = ctx.currentTime;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(784, t);
      osc.frequency.exponentialRampToValueAtTime(1046, t + 0.06);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.025, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.1);
    } catch (e) {}
  }

  function playCelSound(kind) {
    var ctx = ensureAudio();
    if (!ctx) return;
    try {
      var t = ctx.currentTime;
      var notes = kind === 'burst' ? [523.25, 659.25, 783.99, 1046.5] : [440, 587.33];
      var i;
      for (i = 0; i < notes.length; i += 1) {
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        var st = t + i * 0.075;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(notes[i], st);
        g.gain.setValueAtTime(0.0001, st);
        g.gain.exponentialRampToValueAtTime(kind === 'burst' ? 0.045 : 0.025, st + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 0.42);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(st);
        osc.stop(st + 0.44);
      }
    } catch (e) {}
  }

  /* ======================================================================
     相机、视口拟合、平滑飞行与点击定位
     ====================================================================== */
  function toScreen(wx, wy) {
    return {
      x: M.w / 2 + (wx - M.cam.x) * M.cam.s,
      y: M.h / 2 + (wy - M.cam.y) * M.cam.s
    };
  }

  function toWorld(sx, sy) {
    return {
      x: (sx - M.w / 2) / M.cam.s + M.cam.x,
      y: (sy - M.h / 2) / M.cam.s + M.cam.y
    };
  }

  function worldBounds() {
    var lay = M.view && M.view.layout;
    if (!lay || !lay.clusters || !lay.clusters.length) {
      return { minX: 0, minY: 0, maxX: 1200, maxY: 700, cx: 600, cy: 350, w: 1200, h: 700 };
    }
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    var i, cl;
    for (i = 0; i < lay.clusters.length; i += 1) {
      cl = lay.clusters[i];
      if (cl.cx - cl.r - 40 < minX) minX = cl.cx - cl.r - 40;
      if (cl.cx + cl.r + 40 > maxX) maxX = cl.cx + cl.r + 40;
      if (cl.cy - cl.r - 34 < minY) minY = cl.cy - cl.r - 34;
      if (cl.cy + cl.r + 68 > maxY) maxY = cl.cy + cl.r + 68;
    }
    return {
      minX: minX, minY: minY, maxX: maxX, maxY: maxY,
      cx: (minX + maxX) / 2, cy: (minY + maxY) / 2,
      w: Math.max(240, maxX - minX), h: Math.max(200, maxY - minY)
    };
  }

  function fitCamera(immediate) {
    if (!M.w || !M.h) return;
    var b = worldBounds();
    var padX = M.w < 640 ? 36 : 92;
    var padY = M.w < 640 ? 96 : 112;
    var availW = Math.max(160, M.w - padX * 2);
    var availH = Math.max(140, M.h - padY * 2);
    var fit = clamp(Math.min(availW / b.w, availH / b.h), 0.16, 2.2);
    M.cam.fit = fit;
    M.cam.tx = b.cx;
    M.cam.ty = b.cy;
    M.cam.ts = fit;
    M.cam.fitted = true;
    if (immediate || reducedMotion()) {
      M.cam.x = b.cx;
      M.cam.y = b.cy;
      M.cam.s = fit;
    }
    updateZoomPct();
    ensureAnimLoop();
  }

  function flyTo(wx, wy, targetScale) {
    var minS = M.cam.fit * 0.5;
    var maxS = Math.max(3.4, M.cam.fit * 4.5);
    var ts = clamp(targetScale != null ? targetScale : M.cam.ts, minS, maxS);
    M.cam.tx = wx;
    M.cam.ty = wy;
    M.cam.ts = ts;
    updateZoomPct();
    if (reducedMotion()) {
      M.cam.x = wx;
      M.cam.y = wy;
      M.cam.s = ts;
      syncActiveChapterByCam();
      drawOnce();
      return;
    }
    ensureAnimLoop();
  }

  function flyToCluster(clusterId, zoomIn) {
    var cl = M.clusterMap[clusterId];
    if (!cl) return;
    M.activeChapterId = cl.id;
    var span = (cl.r + 38) * 2;
    var fitCluster = Math.min(M.w || 720, M.h || 540) * (zoomIn ? 0.64 : 0.48) / Math.max(120, span);
    var ts = clamp(fitCluster, M.cam.fit * 1.1, Math.max(2.4, M.cam.fit * 3.4));
    flyTo(cl.cx, cl.cy + 14, zoomIn ? ts : Math.max(M.cam.s, M.cam.fit * 1.25));
  }

  function syncActiveChapterByCam() {
    var lay = M.view && M.view.layout;
    if (!lay || !lay.clusters || !lay.clusters.length) return;
    var best = null, bestD = Infinity, i, cl, dx, dy, d;
    for (i = 0; i < lay.clusters.length; i += 1) {
      cl = lay.clusters[i];
      dx = cl.cx - M.cam.x;
      dy = cl.cy - M.cam.y;
      d = dx * dx + dy * dy;
      if (d < bestD && Math.sqrt(d) <= cl.r * 2.8) {
        bestD = d;
        best = cl;
      }
    }
    if (best && best.id !== M.activeChapterId) {
      M.activeChapterId = best.id;
      if (M.tab === 'chapters' && M.panelBody) {
        var nodes = M.panelBody.querySelectorAll('.star-ch-item');
        for (i = 0; i < nodes.length; i += 1) {
          if (nodes[i].dataset && nodes[i].dataset.chapterId === M.activeChapterId) {
            nodes[i].classList.add('active');
          } else {
            nodes[i].classList.remove('active');
          }
        }
      }
    }
  }

  function spawnTapRipple(st) {
    if (!st) return;
    M.rings.push({
      x: st.x, y: st.y, r: 4, vr: 68, life: 0.5, max: 0.5,
      color: 'rgba(143,199,255,0.85)', lw: 1.8
    });
    ensureAnimLoop();
  }

  function selectStar(kid, opts) {
    var cfg = opts || {};
    var info = M.infoMap[kid];
    var pos = M.view && M.view.layout && M.view.layout.stars && M.view.layout.stars[kid];
    if (!info || !pos) return;
    if (M.chipAnchorKid) M.hover = '';
    M.chipAnchorKid = '';
    if (M.selected !== kid) M.kgExpand = {};
    M.selected = kid;
    M.userFocused = true;
    M.activeChapterId = pos.chapterId || M.activeChapterId;
    if (cfg.switchTab !== false) {
      if (M.tab !== 'detail') M.prevTab = M.tab;
      M.tab = 'detail';
    }
    if (cfg.playTap) {
      spawnTapRipple(pos);
      playTapSound();
    }
    var focusMode = cfg.focusMode || 'gentle';
    if (focusMode === 'zoom') {
      flyTo(pos.x, pos.y, Math.max(M.cam.s, M.cam.fit * 1.9, 1.35));
    } else if (focusMode === 'gentle') {
      var sp = toScreen(pos.x, pos.y);
      var outX = sp.x < M.w * 0.16 || sp.x > M.w * 0.84;
      var outY = sp.y < M.h * 0.18 || sp.y > M.h * 0.82;
      if (outX || outY || M.cam.s < M.cam.fit * 0.85) {
        flyTo(pos.x, pos.y, Math.max(M.cam.s, M.cam.fit * 1.15));
      }
    }
    syncKgLegend();
    renderPanelTabs();
    renderPanelBody();
    drawOnce();
  }

  function updateZoomPct() {
    if (!M.zoomPctEl) return;
    var pct = M.cam.fit > 0 ? Math.round((M.cam.ts / M.cam.fit) * 100) : 100;
    M.zoomPctEl.textContent = pct + '%';
  }

  function zoomByFactor(factor, anchorX, anchorY) {
    var oldS = M.cam.ts || M.cam.s || 1;
    var newS = clamp(oldS * factor, M.cam.fit * 0.5, Math.max(3.6, M.cam.fit * 4.5));
    if (anchorX != null && anchorY != null && M.w && M.h) {
      var wp = toWorld(anchorX, anchorY);
      var nx = wp.x - (anchorX - M.w / 2) / newS;
      var ny = wp.y - (anchorY - M.h / 2) / newS;
      flyTo(nx, ny, newS);
    } else {
      flyTo(M.cam.tx, M.cam.ty, newS);
    }
    updateZoomPct();
  }

  /* ======================================================================
     Canvas 舞台绘制、粒子庆祝与小地图绘制
     ====================================================================== */
  function roundRectPath(c, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.lineTo(x + w - rad, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rad);
    c.lineTo(x + w, y + h - rad);
    c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    c.lineTo(x + rad, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rad);
    c.lineTo(x, y + rad);
    c.quadraticCurveTo(x, y, x + rad, y);
    c.closePath();
  }

  function sizeMinimap() {
    if (!M.minimap) return;
    var dpr = M.dpr || 1;
    M.minimap.width = Math.round(124 * dpr);
    M.minimap.height = Math.round(76 * dpr);
    M.mctx = M.minimap.getContext ? M.minimap.getContext('2d') : null;
  }

  function sizeCanvas() {
    if (!M.canvas || !M.stage) return false;
    var rect = M.stage.getBoundingClientRect ? M.stage.getBoundingClientRect() : { width: 0, height: 0 };
    var w = Math.max(320, Math.floor(rect.width || M.stage.clientWidth || 720));
    var h = Math.max(300, Math.floor(rect.height || M.stage.clientHeight || 540));
    var dpr = Math.min(2, Math.max(1, win.devicePixelRatio || 1));
    M.w = w;
    M.h = h;
    M.dpr = dpr;
    M.canvas.width = Math.round(w * dpr);
    M.canvas.height = Math.round(h * dpr);
    M.canvas.style.width = w + 'px';
    M.canvas.style.height = h + 'px';
    M.ctx = M.canvas.getContext ? M.canvas.getContext('2d') : null;
    M.bg = null;
    sizeMinimap();
    return true;
  }

  function seededRand(seed) {
    var s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function ensureBg() {
    if (M.bg || !M.ctx || !M.w || !M.h) return;
    var off = doc.createElement('canvas');
    off.width = Math.round(M.w * M.dpr);
    off.height = Math.round(M.h * M.dpr);
    var c = off.getContext ? off.getContext('2d') : null;
    if (!c) return;
    c.setTransform(M.dpr, 0, 0, M.dpr, 0, 0);

    var g = c.createRadialGradient(M.w * 0.48, M.h * 0.44, 20, M.w * 0.5, M.h * 0.5, Math.max(M.w, M.h) * 0.78);
    g.addColorStop(0, '#131a3d');
    g.addColorStop(0.55, '#0b1029');
    g.addColorStop(1, '#070b1e');
    c.fillStyle = g;
    c.fillRect(0, 0, M.w, M.h);

    var sc = subjMeta(M.subject).color;
    var g2 = c.createRadialGradient(M.w * 0.72, M.h * 0.25, 10, M.w * 0.72, M.h * 0.25, Math.max(M.w, M.h) * 0.46);
    g2.addColorStop(0, hexWithAlpha(sc, 0.08));
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g2;
    c.fillRect(0, 0, M.w, M.h);

    var seed = 101;
    var i;
    for (i = 0; i < M.subject.length; i += 1) seed += M.subject.charCodeAt(i) * (i + 7);
    var rnd = seededRand(seed);
    M.bgStars = [];
    for (i = 0; i < 110; i += 1) {
      var bx = rnd() * M.w;
      var by = rnd() * M.h;
      var br = 0.5 + rnd() * 1.1;
      var ba = 0.14 + rnd() * 0.45;
      M.bgStars.push({ x: bx, y: by, r: br, a: ba, phase: rnd() * Math.PI * 2 });
      c.fillStyle = 'rgba(210,232,255,' + ba.toFixed(2) + ')';
      c.beginPath();
      c.arc(bx, by, br, 0, Math.PI * 2);
      c.fill();
    }
    M.bg = off;
  }

  function hexWithAlpha(hex, alpha) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return 'rgba(143,199,255,' + alpha + ')';
    var n = parseInt(m[1], 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + alpha + ')';
  }

  function boxesOverlap(a, b) {
    return !(a.x2 < b.x1 || a.x1 > b.x2 || a.y2 < b.y1 || a.y1 > b.y2);
  }

  function boxCollides(box, placedBoxes) {
    var i;
    if (!placedBoxes || !placedBoxes.length) return false;
    for (i = 0; i < placedBoxes.length; i += 1) {
      if (boxesOverlap(box, placedBoxes[i])) return true;
    }
    return false;
  }

  function isChipPair(aKid, bKid) {
    if (!M.chipAnchorKid || !M.hover) return false;
    return (aKid === M.chipAnchorKid && bKid === M.hover) || (bKid === M.chipAnchorKid && aKid === M.hover);
  }

  function calcQuadCtrl(ax, ay, bx, by, aKid, bKid, boost) {
    var dx = bx - ax;
    var dy = by - ay;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1) return { cx: (ax + bx) * 0.5, cy: (ay + by) * 0.5, len: len };
    var swap = String(aKid || '') > String(bKid || '');
    var key = swap ? (bKid + '|' + aKid) : (aKid + '|' + bKid);
    var hv = hashStr(key);
    var sign = (hv % 2 === 0) ? 1 : -1;
    if (swap) sign = -sign;
    var ratio = 0.08 + ((hv >> 3) % 5) * 0.014;
    var offset = sign * Math.min(boost ? 38 : 28, len * ratio);
    var nx = -dy / len;
    var ny = dx / len;
    return {
      cx: (ax + bx) * 0.5 + nx * offset,
      cy: (ay + by) * 0.5 + ny * offset,
      len: len
    };
  }

  function drawArrowHead(c, px, py, ang, sz) {
    var cos = Math.cos(ang), sin = Math.sin(ang);
    var back = sz * 1.45;
    var wing = sz * 0.62;
    var notch = sz * 0.95;
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(px - cos * back - sin * wing, py - sin * back + cos * wing);
    c.lineTo(px - cos * notch, py - sin * notch);
    c.lineTo(px - cos * back + sin * wing, py - sin * back - cos * wing);
    c.closePath();
    c.fill();
  }

  function drawQuadEdge(c, ax, ay, bx, by, aKid, bKid, opt) {
    if ((ax < -60 && bx < -60) || (ax > M.w + 60 && bx > M.w + 60) ||
        (ay < -60 && by < -60) || (ay > M.h + 60 && by > M.h + 60)) return;
    var ctrl = calcQuadCtrl(ax, ay, bx, by, aKid, bKid, opt && opt.boost);
    if (ctrl.len < 1) return;
    c.save();
    if (opt && opt.alpha != null) c.globalAlpha = opt.alpha;
    c.strokeStyle = (opt && opt.stroke) || 'rgba(143,199,255,0.28)';
    c.lineWidth = (opt && opt.width) || 1.1;
    if (c.setLineDash) c.setLineDash((opt && opt.dash) || []);
    c.beginPath();
    c.moveTo(ax, ay);
    c.quadraticCurveTo(ctrl.cx, ctrl.cy, bx, by);
    c.stroke();

    if (opt && opt.arrow && ctrl.len >= (opt.minArrowLen || 15)) {
      var gap = opt.arrowGap != null ? opt.arrowGap : 9;
      var u = clamp(1 - gap / Math.max(ctrl.len, 1), 0.52, 0.94);
      var omu = 1 - u;
      var px = omu * omu * ax + 2 * omu * u * ctrl.cx + u * u * bx;
      var py = omu * omu * ay + 2 * omu * u * ctrl.cy + u * u * by;
      var tx = 2 * omu * (ctrl.cx - ax) + 2 * u * (bx - ctrl.cx);
      var ty = 2 * omu * (ctrl.cy - ay) + 2 * u * (by - ctrl.cy);
      c.fillStyle = opt.arrowFill || c.strokeStyle;
      drawArrowHead(c, px, py, Math.atan2(ty, tx), opt.arrowSize || 5.2);
    }
    c.restore();
  }

  function drawPartialRay(c, ax, ay, bx, by, aKid, bKid, opt) {
    var ctrl = calcQuadCtrl(ax, ay, bx, by, aKid, bKid, false);
    if (ctrl.len < 8) return;
    var rayPx = (opt && opt.rayPx) || 52;
    var uEnd = clamp(rayPx / ctrl.len, 0.04, 0.42);
    var omu = 1 - uEnd;
    var c1x = ax + (ctrl.cx - ax) * uEnd;
    var c1y = ay + (ctrl.cy - ay) * uEnd;
    var p1x = omu * omu * ax + 2 * omu * uEnd * ctrl.cx + uEnd * uEnd * bx;
    var p1y = omu * omu * ay + 2 * omu * uEnd * ctrl.cy + uEnd * uEnd * by;
    if ((ax < -60 && p1x < -60) || (ax > M.w + 60 && p1x > M.w + 60) ||
        (ay < -60 && p1y < -60) || (ay > M.h + 60 && p1y > M.h + 60)) return;

    c.save();
    if (opt && opt.alpha != null) c.globalAlpha = opt.alpha;
    if (c.createLinearGradient) {
      var grd = c.createLinearGradient(ax, ay, p1x, p1y);
      grd.addColorStop(0, (opt && opt.startColor) || 'rgba(192,168,255,0.60)');
      grd.addColorStop(1, (opt && opt.endColor) || 'rgba(192,168,255,0)');
      c.strokeStyle = grd;
    } else {
      c.strokeStyle = (opt && opt.startColor) || 'rgba(192,168,255,0.45)';
    }
    c.lineWidth = (opt && opt.width) || 1.25;
    if (c.setLineDash) c.setLineDash((opt && opt.dash) || []);
    c.beginPath();
    c.moveTo(ax, ay);
    c.quadraticCurveTo(c1x, c1y, p1x, p1y);
    c.stroke();

    if (opt && opt.arrow) {
      var uTip = uEnd * 0.62;
      var omTip = 1 - uTip;
      var tx = 2 * omTip * (ctrl.cx - ax) + 2 * uTip * (bx - ctrl.cx);
      var ty = 2 * omTip * (ctrl.cy - ay) + 2 * uTip * (by - ctrl.cy);
      var px = omTip * omTip * ax + 2 * omTip * uTip * ctrl.cx + uTip * uTip * bx;
      var py = omTip * omTip * ay + 2 * omTip * uTip * ctrl.cy + uTip * uTip * by;
      c.fillStyle = (opt && opt.arrowFill) || 'rgba(255,217,138,0.68)';
      drawArrowHead(c, px, py, Math.atan2(ty, tx), opt.arrowSize || 4.4);
    }
    c.restore();
  }

  function drawCrossBridgeBadge(c, sx, sy, state, alphaScale, rm, t) {
    c.save();
    c.globalAlpha = alphaScale;
    var ringR = state === 'lit' ? 9.4 : (state === 'glimmer' ? 8.2 : 6.6);
    c.strokeStyle = 'rgba(45,212,191,0.48)';
    c.lineWidth = 0.95;
    c.beginPath();
    c.arc(sx, sy, ringR, 0, Math.PI * 2);
    c.stroke();

    var bx = sx + (state === 'lit' ? 8.6 : 7.2);
    var by = sy - (state === 'lit' ? 8.4 : 7.0);
    var sz = 3.1 + (rm ? 0 : Math.sin(t * 0.004 + sx) * 0.35);
    var inn = sz * 0.36;
    c.fillStyle = '#2dd4bf';
    c.beginPath();
    c.moveTo(bx, by - sz);
    c.lineTo(bx + inn, by - inn);
    c.lineTo(bx + sz, by);
    c.lineTo(bx + inn, by + inn);
    c.lineTo(bx, by + sz);
    c.lineTo(bx - inn, by + inn);
    c.lineTo(bx - sz, by);
    c.lineTo(bx - inn, by - inn);
    c.closePath();
    c.fill();

    c.fillStyle = '#ccfbf1';
    c.beginPath();
    c.arc(bx, by, 0.95, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  function drawStarPoint(c, sx, sy, state, info, isSel, isHov, isCel, alphaScale, rm, t) {
    var pulse = rm ? 0 : Math.sin(t * 0.0032 + sx * 0.02);
    c.save();
    c.globalAlpha = alphaScale;

    if (isCel) {
      var cg = c.createRadialGradient(sx, sy, 2, sx, sy, 32);
      cg.addColorStop(0, 'rgba(255,244,200,0.92)');
      cg.addColorStop(0.4, 'rgba(244,185,66,0.45)');
      cg.addColorStop(1, 'rgba(244,185,66,0)');
      c.fillStyle = cg;
      c.beginPath();
      c.arc(sx, sy, 32, 0, Math.PI * 2);
      c.fill();
    }

    if (state === 'lit') {
      var lr = 16 + (rm ? 0 : pulse * 2.2);
      var lg = c.createRadialGradient(sx, sy, 1, sx, sy, lr);
      lg.addColorStop(0, 'rgba(255,240,185,0.88)');
      lg.addColorStop(0.38, 'rgba(244,185,66,0.34)');
      lg.addColorStop(1, 'rgba(244,185,66,0)');
      c.fillStyle = lg;
      c.beginPath();
      c.arc(sx, sy, lr, 0, Math.PI * 2);
      c.fill();

      var ray = 7.5 + (rm ? 0 : pulse * 1.1);
      c.strokeStyle = 'rgba(255,232,163,0.72)';
      c.lineWidth = 1.15;
      c.beginPath();
      c.moveTo(sx - ray, sy); c.lineTo(sx + ray, sy);
      c.moveTo(sx, sy - ray); c.lineTo(sx, sy + ray);
      c.stroke();

      c.fillStyle = '#ffd98a';
      c.beginPath();
      c.arc(sx, sy, 4.4, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#fff9e6';
      c.beginPath();
      c.arc(sx, sy, 2.0, 0, Math.PI * 2);
      c.fill();
    } else if (state === 'glimmer') {
      var gr = 12 + (rm ? 0 : pulse * 2.0);
      var gg = c.createRadialGradient(sx, sy, 1, sx, sy, gr);
      gg.addColorStop(0, 'rgba(143,199,255,0.68)');
      gg.addColorStop(0.5, 'rgba(143,199,255,0.22)');
      gg.addColorStop(1, 'rgba(143,199,255,0)');
      c.fillStyle = gg;
      c.beginPath();
      c.arc(sx, sy, gr, 0, Math.PI * 2);
      c.fill();

      var prog = clamp((info.samples || 0) / 2, 0.25, 0.9);
      c.strokeStyle = 'rgba(143,199,255,0.85)';
      c.lineWidth = 1.4;
      c.beginPath();
      c.arc(sx, sy, 6.2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
      c.stroke();

      c.fillStyle = '#bce0ff';
      c.beginPath();
      c.arc(sx, sy, 3.2, 0, Math.PI * 2);
      c.fill();
    } else if (state === 'dark') {
      var dg = c.createRadialGradient(sx, sy, 0.5, sx, sy, 6.2);
      dg.addColorStop(0, 'rgba(110,136,188,0.38)');
      dg.addColorStop(1, 'rgba(110,136,188,0)');
      c.fillStyle = dg;
      c.beginPath();
      c.arc(sx, sy, 6.2, 0, Math.PI * 2);
      c.fill();

      c.strokeStyle = 'rgba(148,172,218,0.34)';
      c.lineWidth = 0.85;
      c.beginPath();
      c.arc(sx, sy, 3.0, 0, Math.PI * 2);
      c.stroke();

      c.fillStyle = '#b8c7e8';
      c.beginPath();
      c.arc(sx, sy, 1.55, 0, Math.PI * 2);
      c.fill();
    } else {
      c.strokeStyle = 'rgba(100,116,139,0.32)';
      c.lineWidth = 0.8;
      c.beginPath();
      c.arc(sx, sy, 2.4, 0, Math.PI * 2);
      c.stroke();

      c.fillStyle = 'rgba(100,116,139,0.48)';
      c.beginPath();
      c.arc(sx, sy, 1.0, 0, Math.PI * 2);
      c.fill();
    }

    if (isHov && !isSel) {
      c.strokeStyle = 'rgba(143,199,255,0.92)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(sx, sy, 9.5, 0, Math.PI * 2);
      c.stroke();
    }

    if (isSel) {
      var br = 12 + (rm ? 0 : Math.sin(t * 0.005) * 2.2);
      c.strokeStyle = '#ffd98a';
      c.lineWidth = 1.8;
      c.beginPath();
      c.arc(sx, sy, br, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = 'rgba(255,217,138,0.34)';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(sx, sy, br + 4.5, 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
  }

  function drawSelectedCallout(c, sx, sy, info, placedBoxes) {
    var badge = info.state === 'lit' && info.accuracy != null
      ? (info.accuracy + '%')
      : (info.active ? (info.samples + '/2') : '待建设');
    var label = String(info.title || info.kid);
    if (label.length > 14) label = label.slice(0, 13) + '…';

    c.save();
    c.font = '600 11px system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif';
    var tw = c.measureText(label).width;
    c.font = '600 10px system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif';
    var bw = c.measureText(badge).width;
    var boxW = Math.ceil(tw + bw + 34);
    var boxH = 24;
    var boxX = clamp(sx - boxW / 2, 8, M.w - boxW - 8);
    if (placedBoxes) {
      placedBoxes.push({ x1: sx - 20, y1: sy - 20, x2: sx + 20, y2: sy + 20 });
    }
    var bottomBox = { x1: boxX - 4, y1: sy + 28 - 4, x2: boxX + boxW + 4, y2: sy + 28 + boxH + 4 };
    var topBox = { x1: boxX - 4, y1: sy - 28 - boxH - 4, x2: boxX + boxW + 4, y2: sy - 28 + 4 };
    var bottomOut = sy + 28 + boxH > M.h - 10;
    var bottomHit = boxCollides(bottomBox, placedBoxes);
    var topIn = sy - 28 - boxH >= 10;
    var topHit = boxCollides(topBox, placedBoxes);
    var lineTop = sy + 13;
    var boxY = sy + 28;
    if ((bottomOut && topIn) || (bottomHit && topIn && !topHit)) {
      boxY = sy - 28 - boxH;
      lineTop = sy - 13;
    }

    c.strokeStyle = 'rgba(244,185,66,0.7)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(sx, lineTop);
    c.lineTo(sx, boxY > sy ? boxY : boxY + boxH);
    c.stroke();

    roundRectPath(c, boxX, boxY, boxW, boxH, 12);
    c.fillStyle = 'rgba(9,16,36,0.9)';
    c.fill();
    c.strokeStyle = 'rgba(244,185,66,0.6)';
    c.lineWidth = 1;
    c.stroke();

    var dotC = (STATE_INFO[info.state] && STATE_INFO[info.state].color) || '#8fc7ff';
    c.fillStyle = dotC;
    c.beginPath();
    c.arc(boxX + 11, boxY + boxH / 2, 3.2, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#f1f5f9';
    c.font = '600 11px system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif';
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.fillText(label, boxX + 18, boxY + boxH / 2 + 0.5);

    c.fillStyle = info.state === 'lit' ? '#ffd98a' : '#8fc7ff';
    c.font = '600 10px system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif';
    c.textAlign = 'right';
    c.fillText(badge, boxX + boxW - 9, boxY + boxH / 2 + 0.5);

    if (placedBoxes) {
      placedBoxes.push({ x1: boxX - 4, y1: boxY - 4, x2: boxX + boxW + 4, y2: boxY + boxH + 4 });
    }
    c.restore();
  }

  function stepAnimations(dt, now) {
    var rm = reducedMotion();
    var needMore = false;

    var dx = M.cam.tx - M.cam.x;
    var dy = M.cam.ty - M.cam.y;
    var ds = M.cam.ts - M.cam.s;
    if (Math.abs(dx) > 0.2 || Math.abs(dy) > 0.2 || Math.abs(ds) > 0.0005) {
      if (rm) {
        M.cam.x = M.cam.tx; M.cam.y = M.cam.ty; M.cam.s = M.cam.ts;
      } else {
        var ease = 1 - Math.pow(0.001, dt);
        M.cam.x += dx * ease;
        M.cam.y += dy * ease;
        M.cam.s += ds * ease;
        needMore = true;
      }
      syncActiveChapterByCam();
    } else {
      M.cam.x = M.cam.tx; M.cam.y = M.cam.ty; M.cam.s = M.cam.ts;
    }

    var i, p;
    for (i = M.parts.length - 1; i >= 0; i -= 1) {
      p = M.parts[i];
      p.life -= dt;
      if (p.life <= 0) { M.parts.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      needMore = true;
    }
    for (i = M.rings.length - 1; i >= 0; i -= 1) {
      p = M.rings[i];
      p.life -= dt;
      if (p.life <= 0) { M.rings.splice(i, 1); continue; }
      p.r += p.vr * dt;
      needMore = true;
    }
    for (i = M.shocks.length - 1; i >= 0; i -= 1) {
      p = M.shocks[i];
      p.life -= dt;
      if (p.life <= 0) { M.shocks.splice(i, 1); continue; }
      p.r += p.vr * dt;
      needMore = true;
    }

    if (M.cel) {
      needMore = true;
      var elapsed = now - M.cel.t0;
      var starPos = M.view && M.view.layout && M.view.layout.stars && M.view.layout.stars[M.cel.kid];
      if (M.cel.phase === 'fly' && elapsed >= 460) {
        M.cel.phase = 'burst';
        if (starPos) triggerBurstAt(starPos);
        playCelSound('burst');
      } else if (M.cel.phase === 'burst' && elapsed >= 1400) {
        M.cel.phase = 'hold';
      } else if (M.cel.phase === 'hold' && elapsed >= 1950) {
        advanceCelebration();
      }
    }

    return needMore;
  }

  function triggerBurstAt(pos) {
    var rnd = seededRand(Math.floor(pos.x + pos.y * 13 + Date.now() % 997));
    var sc = subjMeta(M.subject).color;
    var palette = ['#ffd98a', '#fff4cc', '#f4b942', sc, '#8fc7ff'];
    var i, ang, spd;
    for (i = 0; i < 34; i += 1) {
      ang = rnd() * Math.PI * 2;
      spd = 28 + rnd() * 95;
      M.parts.push({
        x: pos.x,
        y: pos.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 1.4 + rnd() * 2.2,
        life: 0.65 + rnd() * 0.55,
        max: 1.2,
        color: palette[i % palette.length]
      });
    }
    M.shocks.push({ x: pos.x, y: pos.y, r: 4, vr: 140, life: 0.65, max: 0.65, color: 'rgba(255,217,138,0.85)', lw: 2.4 });
    M.rings.push({ x: pos.x, y: pos.y, r: 6, vr: 90, life: 0.8, max: 0.8, color: 'rgba(143,199,255,0.65)', lw: 1.4 });
  }

  function advanceCelebration() {
    if (!M.cel) return;
    var nextIdx = M.cel.idx + 1;
    if (nextIdx < M.cel.queue.length) {
      beginCelebrationItem(M.cel.queue, nextIdx);
    } else {
      var doneList = M.cel.queue.slice();
      var isReplay = !!M.cel.queue._replay;
      if (typeof M.cel.queue._total === 'number') doneList._total = M.cel.queue._total;
      M.cel = null;
      if (global.StarMap && StarMap.markSeen && !isReplay) {
        try { StarMap.markSeen(doneList); } catch (e) {}
      }
      showCelebrationBanner(doneList);
    }
  }

  function beginCelebrationItem(queue, idx) {
    var kid = queue[idx];
    var pos = M.view && M.view.layout && M.view.layout.stars && M.view.layout.stars[kid];
    if (!pos) {
      M.cel = { queue: queue, idx: idx, kid: kid, t0: Date.now(), phase: 'hold' };
      return;
    }
    M.selected = kid;
    M.activeChapterId = pos.chapterId || M.activeChapterId;
    if (reducedMotion()) {
      flyTo(pos.x, pos.y, Math.max(M.cam.s, M.cam.fit * 1.75, 1.15));
      M.cel = null;
      if (global.StarMap && StarMap.markSeen && !queue._replay) {
        try { StarMap.markSeen(queue); } catch (e) {}
      }
      showCelebrationBanner(queue);
      drawOnce();
      return;
    }
    M.cel = { queue: queue, idx: idx, kid: kid, t0: Date.now(), phase: 'fly' };
    flyTo(pos.x, pos.y, Math.max(M.cam.s, M.cam.fit * 1.75, 1.15));
    playCelSound('focus');
    ensureAnimLoop();
  }

  function startCelebration(kids, isReplay) {
    var list = (kids || []).filter(function (kid) { return !!M.infoMap[kid]; });
    if (!list.length) return;
    if (typeof kids._total === 'number') list._total = kids._total;
    if (isReplay) list._replay = true;
    M.queue = list;
    beginCelebrationItem(list, 0);
  }

  function removeBanner() {
    var existing = doc.body ? doc.body.querySelector('.star-banner') : null;
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    if (M.bannerEl && M.bannerEl.parentNode) M.bannerEl.parentNode.removeChild(M.bannerEl);
    M.bannerEl = null;
  }

  function showCelebrationBanner(kids) {
    if (!doc.body || !kids || !kids.length) return;
    removeBanner();
    var firstKid = kids[0];
    var lastKid = kids[kids.length - 1];
    var totalN = typeof kids._total === 'number' ? Math.max(kids._total, kids.length) : kids.length;
    var subj = (M.infoMap[firstKid] && M.infoMap[firstKid].subject) || M.subject;
    var firstTitle = (M.infoMap[firstKid] && M.infoMap[firstKid].title) || firstKid;
    var text = totalN === 1
      ? ('✦ 星点已点亮：「' + firstTitle + '」')
      : ('✦ 已点亮 ' + totalN + ' 颗新星：「' + firstTitle + '」等');
    var banner = h('div.star-banner', [
      h('span.star-banner-text', text),
      h('button.star-banner-go', {
        type: 'button',
        onClick: function () {
          removeBanner();
          if (global.App && App.current && App.current() !== 'mastery') {
            M.subject = subj;
            M.selected = lastKid;
            M.tab = 'detail';
            if (global.Store && Store.get) {
              Store.get().ui.masteryView = 'star';
              Store.save();
            }
            App.go('mastery');
            return;
          }
          selectStar(lastKid, { focusMode: 'zoom', switchTab: true, playTap: true });
        }
      }, '查看详情'),
      h('button.star-banner-x', {
        type: 'button',
        'aria-label': '关闭提示',
        onClick: removeBanner
      }, '×')
    ]);
    M.bannerEl = banner;
    doc.body.appendChild(banner);
  }

  function draw(t) {
    if (!M.ctx || !M.w || !M.h || !M.view || !M.view.layout) return;
    ensureBg();
    var c = M.ctx;
    var rm = reducedMotion();
    var lay = M.view.layout;
    var filterOn = hasActiveFilter();

    c.setTransform(M.dpr, 0, 0, M.dpr, 0, 0);
    if (M.bg) {
      c.drawImage(M.bg, 0, 0, M.w, M.h);
    } else {
      c.fillStyle = '#070b1e';
      c.fillRect(0, 0, M.w, M.h);
    }

    var i, cl, p, sr;
    M.clusterLabelBoxes = [];

    /* 1. 星座星云、分节子星云底雾、外环 r+9 与金色进度弧 */
    for (i = 0; i < (lay.clusters || []).length; i += 1) {
      cl = lay.clusters[i];
      p = toScreen(cl.cx, cl.cy);
      sr = cl.r * M.cam.s;
      if (p.x + sr + 70 < 0 || p.x - sr - 70 > M.w || p.y + sr + 90 < 0 || p.y - sr - 70 > M.h) continue;

      var activeN = (cl.activeKids || []).length;
      var litN = 0, k;
      for (k = 0; k < activeN; k += 1) {
        var inf = M.infoMap[cl.activeKids[k]];
        if (inf && inf.state === 'lit') litN += 1;
      }
      var done = activeN > 0 && litN === activeN;
      var isActCl = M.activeChapterId === cl.id || M.hoverCluster === cl.id;

      if (done) {
        var cg = c.createRadialGradient(p.x, p.y, sr * 0.15, p.x, p.y, sr + 28 * M.cam.s);
        cg.addColorStop(0, 'rgba(255,217,138,0.12)');
        cg.addColorStop(0.6, 'rgba(244,185,66,0.05)');
        cg.addColorStop(1, 'rgba(244,185,66,0)');
        c.fillStyle = cg;
        c.beginPath();
        c.arc(p.x, p.y, sr + 28 * M.cam.s, 0, Math.PI * 2);
        c.fill();
      } else {
        var nebR = sr + 22 * M.cam.s;
        var nb = c.createRadialGradient(p.x, p.y, sr * 0.1, p.x, p.y, nebR);
        nb.addColorStop(0, 'rgba(38,62,118,0.22)');
        nb.addColorStop(0.65, 'rgba(20,34,72,0.08)');
        nb.addColorStop(1, 'rgba(10,16,38,0)');
        c.fillStyle = nb;
        c.beginPath();
        c.arc(p.x, p.y, nebR, 0, Math.PI * 2);
        c.fill();

        if (litN > 0) {
          var wAlpha = clamp(0.05 + 0.06 * (litN / Math.max(activeN, 1)), 0.05, 0.11);
          var wgR = sr + 16 * M.cam.s;
          var wg = c.createRadialGradient(p.x, p.y, sr * 0.08, p.x, p.y, wgR);
          wg.addColorStop(0, 'rgba(244,185,66,' + wAlpha.toFixed(3) + ')');
          wg.addColorStop(0.55, 'rgba(255,217,138,0.03)');
          wg.addColorStop(1, 'rgba(244,185,66,0)');
          c.fillStyle = wg;
          c.beginPath();
          c.arc(p.x, p.y, wgR, 0, Math.PI * 2);
          c.fill();
        }
      }

      /* 1b. 分节/分枝子星云底雾 cl.lobes（无硬边框，0.07-0.11 淡靛蓝→微暖金过渡） */
      var lobes = cl.lobes || [];
      var li, lb, lp2, lr2, lAct, lLit, lk, lInf, lRatio, rC, gC, bC, lAlpha, lg2;
      for (li = 0; li < lobes.length; li += 1) {
        lb = lobes[li];
        lp2 = toScreen(lb.cx, lb.cy);
        lr2 = Math.max(14, (lb.r || 20) * M.cam.s * 1.1);
        if (lp2.x + lr2 < 0 || lp2.x - lr2 > M.w || lp2.y + lr2 < 0 || lp2.y - lr2 > M.h) continue;
        lAct = 0;
        lLit = 0;
        for (lk = 0; lk < (lb.kids || []).length; lk += 1) {
          lInf = M.infoMap[lb.kids[lk]];
          if (lInf && lInf.active) {
            lAct += 1;
            if (lInf.state === 'lit') lLit += 1;
          }
        }
        lRatio = lAct > 0 ? clamp(lLit / lAct, 0, 1) : 0;
        rC = Math.round(84 + 162 * lRatio);
        gC = Math.round(118 + 74 * lRatio);
        bC = Math.round(212 - 126 * lRatio);
        lAlpha = 0.07 + 0.04 * lRatio;
        lg2 = c.createRadialGradient(lp2.x, lp2.y, lr2 * 0.05, lp2.x, lp2.y, lr2);
        lg2.addColorStop(0, 'rgba(' + rC + ',' + gC + ',' + bC + ',' + lAlpha.toFixed(3) + ')');
        lg2.addColorStop(0.58, 'rgba(' + rC + ',' + gC + ',' + bC + ',' + (lAlpha * 0.42).toFixed(3) + ')');
        lg2.addColorStop(1, 'rgba(' + rC + ',' + gC + ',' + bC + ',0)');
        c.fillStyle = lg2;
        c.beginPath();
        c.arc(lp2.x, lp2.y, lr2, 0, Math.PI * 2);
        c.fill();
      }

      var ringR = (cl.r + 9) * M.cam.s;
      c.strokeStyle = isActCl ? 'rgba(143,199,255,0.28)' : 'rgba(143,199,255,0.12)';
      c.lineWidth = isActCl ? 1.5 : 1.1;
      c.beginPath();
      c.arc(p.x, p.y, ringR, 0, Math.PI * 2);
      c.stroke();

      if (activeN > 0 && litN > 0) {
        var arcEnd = -Math.PI / 2 + Math.PI * 2 * (litN / activeN);
        c.strokeStyle = done ? '#ffd98a' : 'rgba(244,185,66,0.78)';
        c.lineWidth = done ? 2.2 : 1.7;
        c.beginPath();
        c.arc(p.x, p.y, ringR, -Math.PI / 2, arcEnd);
        c.stroke();
      }
    }

    /* 2. 渐进式导图连线（静息主干干净、导图全景模式流向、聚焦放射思维导图） */
    var hasHover = !!(M.hover && M.infoMap[M.hover] && lay.stars[M.hover]);
    var focusKid = hasHover
      ? M.hover
      : ((M.selected && M.infoMap[M.selected] && lay.stars[M.selected]) ? M.selected : '');
    var showStarFocus = !!(focusKid && (hasHover || M.userFocused));
    var edges = lay.edges || [];

    for (i = 0; i < edges.length; i += 1) {
      var ed = edges[i];
      var fromK = ed.from || ed.a;
      var toK = ed.to || ed.b;
      if (showStarFocus && ed.kind === 'prereq' && (fromK === focusKid || toK === focusKid)) continue;
      var sa = lay.stars[fromK], sb = lay.stars[toK];
      if (!sa || !sb) continue;
      var pa = toScreen(sa.x, sa.y), pb = toScreen(sb.x, sb.y);
      var ia = M.infoMap[fromK], ib = M.infoMap[toK];
      var ma = isStarMatchFilter(ia), mb = isStarMatchFilter(ib);
      var edgeAlpha = (filterOn && !ma && !mb) ? 0.16 : 1;
      if (showStarFocus) {
        edgeAlpha *= (M.graphMode && ed.kind === 'prereq') ? 0.36 : 0.22;
      }

      var isPrimary = ed.primary !== false;
      var bothLit = ia && ib && ia.state === 'lit' && ib.state === 'lit';
      var oneLit = ia && ib && (ia.state === 'lit' || ib.state === 'lit' || ia.state === 'glimmer' || ib.state === 'glimmer');
      var idleHeroEdge = !showStarFocus && !M.graphMode && focusKid && isPrimary && (fromK === focusKid || toK === focusKid);

      if (M.graphMode && ed.kind === 'prereq') {
        drawQuadEdge(c, pa.x, pa.y, pb.x, pb.y, fromK, toK, {
          alpha: edgeAlpha,
          stroke: isPrimary ? 'rgba(56,189,248,0.60)' : 'rgba(56,189,248,0.26)',
          width: isPrimary ? 1.35 : 0.95,
          arrow: true,
          arrowSize: isPrimary ? 5.0 : 4.1,
          arrowGap: isPrimary ? 8.5 : 8,
          minArrowLen: isPrimary ? 16 : 24
        });
      } else if (idleHeroEdge) {
        drawQuadEdge(c, pa.x, pa.y, pb.x, pb.y, fromK, toK, {
          alpha: edgeAlpha,
          stroke: bothLit ? 'rgba(255,217,138,0.68)' : 'rgba(143,199,255,0.46)',
          width: 1.35
        });
      } else {
        var baseStroke, baseW;
        if (bothLit) {
          baseStroke = isPrimary ? 'rgba(255,217,138,0.44)' : 'rgba(255,217,138,0.22)';
          baseW = isPrimary ? 1.25 : 0.9;
        } else if (oneLit) {
          baseStroke = isPrimary ? 'rgba(143,199,255,0.25)' : 'rgba(143,199,255,0.12)';
          baseW = isPrimary ? 1.05 : 0.85;
        } else {
          baseStroke = isPrimary ? 'rgba(120,148,194,0.15)' : 'rgba(120,148,194,0.08)';
          baseW = isPrimary ? 0.95 : 0.8;
        }
        drawQuadEdge(c, pa.x, pa.y, pb.x, pb.y, fromK, toK, {
          alpha: edgeAlpha,
          stroke: baseStroke,
          width: baseW
        });
      }
    }

    /* 2b. 聚焦知识网络层（或全图导图模式下对推荐星的柔和流向突显） */
    var neighborKinds = {};
    if (focusKid && (showStarFocus || M.graphMode)) {
      var fPos = lay.stars[focusKid];
      var pf = fPos ? toScreen(fPos.x, fPos.y) : null;
      if (pf) {
        var fInfo = M.infoMap[focusKid];
        var fMatch = isStarMatchFilter(fInfo);
        var relList = showStarFocus ? (M.adjRelated[focusKid] || []) : [];
        var preList = M.adjPrereq[focusKid] || [];
        var unlList = M.adjUnlock[focusKid] || [];
        var ri, rItem, rStar, rPt, rMatch, rAlpha, pairHit;

        /* 2b-1. 横向关联拓展弧（同章全画 + 跨章短射渐隐提示弧 / 悬停芯片拉通亮线） */
        for (ri = 0; ri < relList.length; ri += 1) {
          rItem = relList[ri];
          neighborKinds[rItem.kid] = neighborKinds[rItem.kid] || 'related';
          rStar = lay.stars[rItem.kid];
          if (!rStar) continue;
          rPt = toScreen(rStar.x, rStar.y);
          rMatch = isStarMatchFilter(M.infoMap[rItem.kid]);
          rAlpha = (filterOn && !fMatch && !rMatch) ? 0.45 : 1;
          pairHit = isChipPair(focusKid, rItem.kid);
          if (!rItem.crossChapter || pairHit) {
            drawQuadEdge(c, pf.x, pf.y, rPt.x, rPt.y, focusKid, rItem.kid, {
              alpha: rAlpha,
              stroke: pairHit ? 'rgba(192,168,255,0.92)' : 'rgba(192,168,255,0.58)',
              width: pairHit ? 1.85 : 1.25,
              dash: [4, 4],
              boost: pairHit
            });
          } else {
            drawPartialRay(c, pf.x, pf.y, rPt.x, rPt.y, focusKid, rItem.kid, {
              alpha: rAlpha,
              rayPx: 50,
              startColor: 'rgba(192,168,255,0.62)',
              endColor: 'rgba(192,168,255,0)',
              width: 1.3,
              dash: [4, 3]
            });
          }
        }

        /* 2b-2. 前置先修边（青蓝 + 箭头指向 focusKid；dark/dormant 前置带虚线） */
        for (ri = 0; ri < preList.length; ri += 1) {
          rItem = preList[ri];
          neighborKinds[rItem.kid] = 'prereq';
          rStar = lay.stars[rItem.kid];
          if (!rStar) continue;
          rPt = toScreen(rStar.x, rStar.y);
          var preInf = M.infoMap[rItem.kid];
          rMatch = isStarMatchFilter(preInf);
          rAlpha = (filterOn && !fMatch && !rMatch) ? 0.45 : (showStarFocus ? 1 : 0.85);
          pairHit = isChipPair(focusKid, rItem.kid);
          var preNeedStudy = !preInf || preInf.state === 'dark' || preInf.state === 'dormant';
          drawQuadEdge(c, rPt.x, rPt.y, pf.x, pf.y, rItem.kid, focusKid, {
            alpha: rAlpha,
            stroke: pairHit ? 'rgba(56,189,248,0.96)' : 'rgba(56,189,248,0.88)',
            width: pairHit ? 2.15 : (rItem.primary ? 1.8 : 1.35),
            dash: preNeedStudy ? [5, 4] : [],
            arrow: true,
            arrowSize: pairHit ? 6.2 : 5.4,
            arrowGap: 12.5,
            minArrowLen: 15,
            boost: pairHit
          });
        }

        /* 2b-3. 进阶解锁边（暖金 + 箭头指向下游；枢纽跨章多线用短射箭头，悬停芯片拉通） */
        var crossUnlCount = 0;
        for (ri = 0; ri < unlList.length; ri += 1) {
          if (unlList[ri].crossChapter) crossUnlCount += 1;
        }
        var denseHub = unlList.length > 16;
        for (ri = 0; ri < unlList.length; ri += 1) {
          rItem = unlList[ri];
          if (!neighborKinds[rItem.kid]) neighborKinds[rItem.kid] = 'unlock';
          rStar = lay.stars[rItem.kid];
          if (!rStar) continue;
          rPt = toScreen(rStar.x, rStar.y);
          rMatch = isStarMatchFilter(M.infoMap[rItem.kid]);
          rAlpha = (filterOn && !fMatch && !rMatch) ? 0.45 : (showStarFocus ? 1 : 0.85);
          pairHit = isChipPair(focusKid, rItem.kid);
          if (rItem.crossChapter && crossUnlCount > 4 && !pairHit) {
            drawPartialRay(c, pf.x, pf.y, rPt.x, rPt.y, focusKid, rItem.kid, {
              alpha: rAlpha,
              rayPx: 54,
              startColor: 'rgba(255,217,138,0.86)',
              endColor: 'rgba(255,217,138,0)',
              width: 1.4,
              arrow: true,
              arrowFill: 'rgba(255,217,138,0.72)',
              arrowSize: 4.5
            });
          } else {
            drawQuadEdge(c, pf.x, pf.y, rPt.x, rPt.y, focusKid, rItem.kid, {
              alpha: rAlpha,
              stroke: pairHit ? 'rgba(255,217,138,0.96)' : (denseHub ? 'rgba(255,217,138,0.64)' : 'rgba(255,217,138,0.88)'),
              width: pairHit ? 2.15 : (denseHub ? 1.15 : (rItem.primary ? 1.8 : 1.35)),
              arrow: true,
              arrowSize: pairHit ? 6.2 : (denseHub ? 4.4 : 5.4),
              arrowGap: 9.5,
              minArrowLen: 15,
              boost: pairHit
            });
          }
        }
      }
    }

    /* 3. 激波与涟漪 */
    for (i = 0; i < M.shocks.length; i += 1) {
      var sh = M.shocks[i];
      p = toScreen(sh.x, sh.y);
      c.save();
      c.globalAlpha = clamp(sh.life / sh.max, 0, 1);
      c.strokeStyle = sh.color || '#ffd98a';
      c.lineWidth = sh.lw || 2;
      c.beginPath();
      c.arc(p.x, p.y, sh.r * M.cam.s, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
    for (i = 0; i < M.rings.length; i += 1) {
      var rg = M.rings[i];
      p = toScreen(rg.x, rg.y);
      c.save();
      c.globalAlpha = clamp(rg.life / rg.max, 0, 1);
      c.strokeStyle = rg.color || 'rgba(143,199,255,0.8)';
      c.lineWidth = rg.lw || 1.5;
      c.beginPath();
      c.arc(p.x, p.y, rg.r * M.cam.s, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }

    /* 4. 星点渲染 + 邻接微环 + 跨学科星桥微标 */
    for (i = 0; i < M.starsArr.length; i += 1) {
      var stItem = M.starsArr[i];
      var sPos = stItem.pos, sInf = stItem.info;
      p = toScreen(sPos.x, sPos.y);
      if (p.x < -30 || p.x > M.w + 30 || p.y < -30 || p.y > M.h + 30) continue;
      var matched = isStarMatchFilter(sInf);
      var aScale = (filterOn && !matched) ? 0.18 : 1;
      if (filterOn && matched) {
        c.save();
        c.strokeStyle = 'rgba(255,217,138,0.42)';
        c.lineWidth = 1.2;
        c.beginPath();
        c.arc(p.x, p.y, 10, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
      var isStarSel = M.selected === sInf.kid;
      var isStarHov = M.hover === sInf.kid;
      if (showStarFocus && !isStarSel && !isStarHov && neighborKinds[sInf.kid]) {
        var nbKind = neighborKinds[sInf.kid];
        c.save();
        c.globalAlpha = aScale * 0.56;
        c.strokeStyle = nbKind === 'prereq' ? '#38bdf8' : (nbKind === 'unlock' ? '#ffd98a' : '#c0a8ff');
        c.lineWidth = 1.1;
        c.beginPath();
        c.arc(p.x, p.y, sInf.state === 'lit' ? 8.0 : 6.2, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
      drawStarPoint(
        c, p.x, p.y, sInf.state, sInf,
        isStarSel,
        isStarHov,
        M.cel && M.cel.kid === sInf.kid,
        aScale, rm, t
      );
      if (sPos.hasCrossBridge) {
        drawCrossBridgeBadge(c, p.x, p.y, sInf.state, aScale, rm, t);
      }
    }

    /* 5. 粒子渲染 */
    for (i = 0; i < M.parts.length; i += 1) {
      var pt = M.parts[i];
      p = toScreen(pt.x, pt.y);
      c.save();
      c.globalAlpha = clamp(pt.life / pt.max, 0, 1);
      c.fillStyle = pt.color || '#ffd98a';
      c.beginPath();
      c.arc(p.x, p.y, pt.r, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    /* 6. 章名下移到簇下方 cl.cy + cl.r + 22（先占位，供选中引线铭牌避让） */
    var placedBoxes = [];
    c.save();
    c.textAlign = 'center';
    c.textBaseline = 'top';
    for (i = 0; i < (lay.clusters || []).length; i += 1) {
      cl = lay.clusters[i];
      var lp = toScreen(cl.cx, cl.cy + cl.r + 22);
      if (lp.x < -120 || lp.x > M.w + 120 || lp.y < -40 || lp.y > M.h + 40) continue;

      var actLen = (cl.activeKids || []).length;
      var litCount = 0;
      for (k = 0; k < actLen; k += 1) {
        if (M.infoMap[cl.activeKids[k]] && M.infoMap[cl.activeKids[k]].state === 'lit') litCount += 1;
      }
      var clDone = actLen > 0 && litCount === actLen;
      var titleStr = (clDone ? '✦ ' : '') + cl.title;
      if (titleStr.length > 18) titleStr = titleStr.slice(0, 17) + '…';
      var subStr = actLen > 0 ? (litCount + ' / ' + actLen) : '待建设';

      c.font = '600 12px system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif';
      var tw = c.measureText(titleStr).width;
      var box = { x1: lp.x - tw / 2 - 8, y1: lp.y - 2, x2: lp.x + tw / 2 + 8, y2: lp.y + 30 };
      placedBoxes.push(box);
      M.clusterLabelBoxes.push({ id: cl.id, x1: box.x1, y1: box.y1, x2: box.x2, y2: box.y2 });

      var clHov = M.hoverCluster === cl.id || M.activeChapterId === cl.id;
      c.fillStyle = clDone ? '#ffd98a' : (clHov ? '#e2e8f0' : 'rgba(203,213,225,0.85)');
      c.fillText(titleStr, lp.x, lp.y);

      c.font = '500 10px system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif';
      c.fillStyle = clDone ? 'rgba(255,217,138,0.88)' : 'rgba(143,199,255,0.72)';
      c.fillText(subStr, lp.x, lp.y + 15);
    }
    c.restore();

    /* 7. 选中星呼吸环外接引线胶囊（避开星座标题与画布边缘） */
    if (M.selected && M.infoMap[M.selected] && lay.stars[M.selected]) {
      var spSel = toScreen(lay.stars[M.selected].x, lay.stars[M.selected].y);
      if (spSel.x > -40 && spSel.x < M.w + 40 && spSel.y > -40 && spSel.y < M.h + 40) {
        drawSelectedCallout(c, spSel.x, spSel.y, M.infoMap[M.selected], placedBoxes);
      }
    }

    /* 8. 星名标签开关 / 放大后自动浮现 */
    var showLabels = M.labels || (M.cam.s >= M.cam.fit * 1.45);
    if (showLabels) {
      var starBoxes = [];
      for (i = 0; i < M.starsArr.length; i += 1) {
        var stItem = M.starsArr[i];
        var op = toScreen(stItem.pos.x, stItem.pos.y);
        if (op.x >= -12 && op.x <= M.w + 12 && op.y >= -12 && op.y <= M.h + 12) {
          starBoxes.push({ kid: stItem.info.kid, x1: op.x - 8, y1: op.y - 8, x2: op.x + 8, y2: op.y + 8 });
        }
      }
      var labelBlocked = function (box, selfKid) {
        if (boxCollides(box, placedBoxes)) return true;
        var si, sb;
        for (si = 0; si < starBoxes.length; si += 1) {
          sb = starBoxes[si];
          if (sb.kid === selfKid) continue;
          if (box.x1 <= sb.x2 && box.x2 >= sb.x1 && box.y1 <= sb.y2 && box.y2 >= sb.y1) {
            return true;
          }
        }
        return false;
      };
      var lblKey = String(M.dataVer || 0) + '|' + String(M.activeChapterId || '') + '|' + (showStarFocus ? focusKid : '');
      var candidates = M.labelCandidates;
      if (!candidates || M.labelCacheKey !== lblKey) {
        candidates = M.starsArr.slice().sort(function (a, b) {
          var pa = (a.info.state === 'lit' ? 3 : (a.info.state === 'glimmer' ? 2 : (a.info.active ? 1 : 0)));
          var pb = (b.info.state === 'lit' ? 3 : (b.info.state === 'glimmer' ? 2 : (b.info.active ? 1 : 0)));
          if (a.pos.chapterId === M.activeChapterId) pa += 2;
          if (b.pos.chapterId === M.activeChapterId) pb += 2;
          if (showStarFocus && neighborKinds[a.info.kid]) pa += 3;
          if (showStarFocus && neighborKinds[b.info.kid]) pb += 3;
          return pb - pa;
        });
        M.labelCacheKey = lblKey;
        M.labelCandidates = candidates;
      }
      c.save();
      c.font = '500 10.5px system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'top';
      for (i = 0; i < candidates.length; i += 1) {
        var cand = candidates[i];
        if (!cand.info.active && M.cam.s < M.cam.fit * 1.6) continue;
        if (cand.info.kid === M.selected) continue;
        if (filterOn && !isStarMatchFilter(cand.info)) continue;
        p = toScreen(cand.pos.x, cand.pos.y);
        if (p.x < 18 || p.x > M.w - 18 || p.y < 14 || p.y > M.h - 28) continue;
        var sName = String(cand.info.title || cand.info.kid);
        if (sName.length > 10) sName = sName.slice(0, 9) + '…';
        var nw = c.measureText(sName).width;
        var lbBottom = { x1: p.x - nw / 2 - 7, y1: p.y + 7, x2: p.x + nw / 2 + 7, y2: p.y + 24 };
        var lbPicked = null;
        var labelY = p.y + 9;
        if (!labelBlocked(lbBottom, cand.info.kid)) {
          lbPicked = lbBottom;
        } else {
          var lbTop = { x1: p.x - nw / 2 - 7, y1: p.y - 23, x2: p.x + nw / 2 + 7, y2: p.y - 7 };
          if (lbTop.y1 >= 4 && !labelBlocked(lbTop, cand.info.kid)) {
            lbPicked = lbTop;
            labelY = p.y - 21;
          }
        }
        if (!lbPicked) continue;
        placedBoxes.push(lbPicked);
        c.fillStyle = cand.info.state === 'lit'
          ? 'rgba(255,232,163,0.92)'
          : (cand.info.state === 'glimmer' ? 'rgba(188,224,255,0.88)' : 'rgba(148,163,184,0.72)');
        c.fillText(sName, p.x, labelY);
      }
      c.restore();
    }

    drawMinimap();
  }

  function drawMinimap() {
    if (!M.minimap || !M.mctx || !M.minimapOpen || !M.view || !M.view.layout) return;
    var mc = M.mctx;
    var mw = 124, mh = 76;
    var dpr = M.dpr || 1;
    var b = worldBounds();
    var pad = 5;
    var scale = Math.min((mw - pad * 2) / b.w, (mh - pad * 2) / b.h);
    var ox = (mw - b.w * scale) / 2 - b.minX * scale;
    var oy = (mh - b.h * scale) / 2 - b.minY * scale;
    M.minimapBox = { ox: ox, oy: oy, scale: scale, mw: mw, mh: mh };

    mc.setTransform(dpr, 0, 0, dpr, 0, 0);
    mc.clearRect(0, 0, mw, mh);
    mc.fillStyle = 'rgba(7,11,30,0.9)';
    mc.fillRect(0, 0, mw, mh);

    var clusters = M.view.layout.clusters || [];
    var i, cl, cx, cy, cr, actN, litN, k;
    for (i = 0; i < clusters.length; i += 1) {
      cl = clusters[i];
      cx = ox + cl.cx * scale;
      cy = oy + cl.cy * scale;
      cr = Math.max(2.2, cl.r * scale);
      actN = (cl.activeKids || []).length;
      litN = 0;
      for (k = 0; k < actN; k += 1) {
        if (M.infoMap[cl.activeKids[k]] && M.infoMap[cl.activeKids[k]].state === 'lit') litN += 1;
      }
      var done = actN > 0 && litN === actN;
      mc.beginPath();
      mc.arc(cx, cy, cr, 0, Math.PI * 2);
      mc.fillStyle = done ? 'rgba(255,217,138,0.28)' : (litN > 0 ? 'rgba(244,185,66,0.12)' : 'rgba(143,199,255,0.06)');
      mc.fill();
      mc.strokeStyle = done ? 'rgba(255,217,138,0.85)' : (litN > 0 ? 'rgba(244,185,66,0.52)' : 'rgba(143,199,255,0.32)');
      mc.lineWidth = M.activeChapterId === cl.id ? 1.4 : 0.9;
      mc.stroke();
    }

    if (M.selected && M.view.layout.stars[M.selected]) {
      var st = M.view.layout.stars[M.selected];
      mc.fillStyle = '#ffd98a';
      mc.beginPath();
      mc.arc(ox + st.x * scale, oy + st.y * scale, 2.2, 0, Math.PI * 2);
      mc.fill();
    }

    if (M.w && M.h && M.cam.s > 0) {
      var vx1 = ox + (M.cam.x - (M.w / 2) / M.cam.s) * scale;
      var vy1 = oy + (M.cam.y - (M.h / 2) / M.cam.s) * scale;
      var vw = (M.w / M.cam.s) * scale;
      var vh = (M.h / M.cam.s) * scale;
      mc.fillStyle = 'rgba(143,199,255,0.12)';
      mc.fillRect(vx1, vy1, vw, vh);
      mc.strokeStyle = '#8fc7ff';
      mc.lineWidth = 1.2;
      mc.strokeRect(vx1, vy1, vw, vh);
    }
  }

  var lastFrameAt = 0;
  var lastDrawAt = 0;
  var IDLE_FRAME_MS = 55;

  function requestRedraw() {
    M.dirty = true;
    if (doc && doc.hidden) return;
    if (reducedMotion()) {
      if (!M.rafId && M.canvas && doc.body && doc.body.contains(M.canvas)) {
        M.rafId = raf(frameTick);
      }
      return;
    }
    ensureAnimLoop();
  }

  function frameTick(ts) {
    M.rafId = 0;
    if (!M.canvas || !doc.body || !doc.body.contains(M.canvas)) {
      detach();
      return;
    }
    if (doc.hidden) return;
    var rm = reducedMotion();
    var now = Date.now();
    var dt = lastFrameAt ? clamp((now - lastFrameAt) / 1000, 0.004, 0.06) : 0.016;
    lastFrameAt = now;
    var hasActive = stepAnimations(dt, now);
    var forceDraw = M.dirty || hasActive || M.dragging || M.minimapDragging;
    if (forceDraw || (!rm && (now - lastDrawAt >= IDLE_FRAME_MS))) {
      M.dirty = false;
      lastDrawAt = now;
      draw(typeof ts === 'number' ? ts : now);
    }
    if (!rm || hasActive) {
      M.rafId = raf(frameTick);
    }
  }

  function ensureAnimLoop() {
    if (reducedMotion()) {
      drawOnce();
      return;
    }
    if (doc && doc.hidden) return;
    if (!M.rafId && M.canvas && doc.body && doc.body.contains(M.canvas)) {
      lastFrameAt = Date.now();
      M.rafId = raf(frameTick);
    }
  }

  function drawOnce() {
    M.dirty = false;
    lastDrawAt = Date.now();
    draw(lastDrawAt);
  }

  /* ======================================================================
     四角毛玻璃浮层与 Popover（规则 / 快捷键 / 窄屏搜索）
     ====================================================================== */
  function renderHud() {
    if (!M.hud) return;
    clearEl(M.hud);
    var c = (M.view && M.view.counts) || getSubjectCounts(M.subject);
    var meta = subjMeta(M.subject);
    var pct = c.active > 0 ? Math.round((c.lit * 100) / c.active) : 0;
    var todayLit = countTodayLit(M.subject);
    var metaLine = '星座 ' + c.chaptersComplete + '/' + c.chaptersActive +
      ' · 微光 ' + c.glimmer +
      ' · 今日 +' + todayLit +
      (c.dormant > 0 ? ' · 待建设 ' + c.dormant : '');

    var ringBox = h('div.star-hud-ring', [
      makeHudRingSvg(c.lit, c.active),
      h('span.star-hud-pct', pct + '%')
    ]);

    var infoBtn = h('button.star-hud-info-btn', {
      type: 'button',
      title: '点亮规则与证据口径',
      'aria-label': '点亮规则与证据口径',
      'aria-expanded': M.popoverMode === 'rules' ? 'true' : 'false',
      onClick: function () { togglePopover('rules'); }
    }, 'ⓘ');

    var info = h('div.star-hud-info', [
      h('div.star-hud-head', [
        h('span', meta.name + '星域'),
        infoBtn
      ]),
      h('div.star-hud-count', [
        h('b.star-hud-num', String(c.lit)),
        h('span.star-hud-den', ' / ' + c.active + ' 颗已点亮')
      ]),
      h('div.star-hud-meta', metaLine)
    ]);

    M.hud.appendChild(ringBox);
    M.hud.appendChild(info);
  }

  function replayCelebration() {
    var targets = collectTargets();
    if (targets.lit.length) {
      var pick = (M.selected && M.infoMap[M.selected] && M.infoMap[M.selected].state === 'lit')
        ? M.selected
        : targets.lit[targets.lit.length - 1].kid;
      startCelebration([pick], true);
      return;
    }
    if (targets.hero) {
      selectStar(targets.hero.kid, { focusMode: 'zoom', switchTab: false, playTap: true });
      var pos = M.view && M.view.layout && M.view.layout.stars && M.view.layout.stars[targets.hero.kid];
      if (pos) {
        M.shocks.push({ x: pos.x, y: pos.y, r: 4, vr: 110, life: 0.6, max: 0.6, color: 'rgba(143,199,255,0.85)', lw: 2 });
        ensureAnimLoop();
      }
      if (global.UI && UI.toast) UI.toast('当前学科暂无已点亮星，已定位到推荐星并演示脉冲');
    } else if (global.UI && UI.toast) {
      UI.toast('当前学科暂无活跃星点');
    }
  }

  function toggleFullscreenStage() {
    M.isFullscreen = !M.isFullscreen;
    if (M.stage) {
      if (M.isFullscreen) M.stage.classList.add('is-fullscreen');
      else M.stage.classList.remove('is-fullscreen');
    }
    renderCanvasTools();
    if (M.fsTimer) {
      win.clearTimeout(M.fsTimer);
      M.fsTimer = 0;
    }
    M.fsTimer = win.setTimeout(function () {
      M.fsTimer = 0;
      if (!M.canvas || !doc.body || !doc.body.contains(M.canvas)) {
        detach();
        return;
      }
      sizeCanvas();
      fitCamera(false);
    }, 30);
  }

  function renderCanvasTools() {
    if (!M.toolsEl) return;
    clearEl(M.toolsEl);
    var soundOn = !global.StarMap || StarMap.prefs().sound;

    M.toolsEl.appendChild(h('button.star-icon-btn', {
      type: 'button',
      title: soundOn ? '音效：已开启（快捷键 M）' : '音效：已静音（快捷键 M）',
      'aria-label': '切换音效',
      'aria-pressed': soundOn ? 'true' : 'false',
      onClick: function () {
        if (global.StarMap && StarMap.setSound) StarMap.setSound(!soundOn);
        renderCanvasTools();
      }
    }, soundOn ? '♪' : '♪̸'));

    M.toolsEl.appendChild(h('button.star-icon-btn', {
      type: 'button',
      title: M.labels ? '星名标签：全景显示（快捷键 L）' : '星名标签：放大后浮现（快捷键 L）',
      'aria-label': '切换星名标签',
      'aria-pressed': M.labels ? 'true' : 'false',
      onClick: function () {
        M.labels = !M.labels;
        renderCanvasTools();
        drawOnce();
      }
    }, 'Aa'));

    var graphIcon = null;
    if (doc.createElementNS) {
      graphIcon = svgEl('svg', {
        viewBox: '0 0 16 16',
        width: '15',
        height: '15',
        fill: 'none',
        'aria-hidden': 'true'
      }, [
        svgEl('path', {
          d: 'M3.5 11.5 L8 4.2 L12.5 9.8 M3.5 11.5 L12.5 9.8',
          stroke: 'currentColor',
          'stroke-width': '1.35',
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round'
        }),
        svgEl('circle', { cx: '8', cy: '4.2', r: '1.7', fill: 'currentColor' }),
        svgEl('circle', { cx: '3.5', cy: '11.5', r: '1.5', fill: 'currentColor' }),
        svgEl('circle', { cx: '12.5', cy: '9.8', r: '1.5', fill: 'currentColor' })
      ]);
    }
    M.toolsEl.appendChild(h('button.star-icon-btn.graph', {
      type: 'button',
      title: M.graphMode ? '导图脉络：全章先修流向已展开（快捷键 G）' : '导图脉络：精简预览（点击或按 G 展开全章先修流向）',
      'aria-label': '切换全景导图脉络',
      'aria-pressed': M.graphMode ? 'true' : 'false',
      onClick: function () {
        M.graphMode = !M.graphMode;
        renderCanvasTools();
        syncKgLegend();
        drawOnce();
      }
    }, graphIcon || '◈'));

    M.toolsEl.appendChild(h('button.star-icon-btn.gold', {
      type: 'button',
      title: '重放点亮仪式',
      'aria-label': '重放点亮仪式',
      onClick: replayCelebration
    }, '✦'));

    M.toolsEl.appendChild(h('button.star-icon-btn', {
      type: 'button',
      title: M.isFullscreen ? '退出全屏舞台（Esc）' : '全屏舞台',
      'aria-label': '切换全屏舞台',
      'aria-pressed': M.isFullscreen ? 'true' : 'false',
      onClick: toggleFullscreenStage
    }, '⛶'));
  }

  function renderLegend() {
    if (!M.legend) return;
    clearEl(M.legend);
    var c = (M.view && M.view.counts) || getSubjectCounts(M.subject);
    var activeOn = hasActiveFilter();

    M.legend.appendChild(h('span.star-legend-label', '筛选'));
    var states = [
      { key: 'lit', label: '已点亮', count: c.lit },
      { key: 'glimmer', label: '微光', count: c.glimmer },
      { key: 'dark', label: '未点亮', count: c.dark }
    ];
    if (c.dormant > 0) states.push({ key: 'dormant', label: '待建设', count: c.dormant });

    var i;
    for (i = 0; i < states.length; i += 1) {
      (function (st) {
        var isSel = !!M.filterStates[st.key];
        var cls = 'button.star-filter-chip' + (isSel ? '.active' : (activeOn ? '.dimmed' : ''));
        M.legend.appendChild(h(cls, {
          type: 'button',
          'aria-pressed': isSel ? 'true' : 'false',
          onClick: function () {
            if (M.filterStates[st.key]) delete M.filterStates[st.key];
            else M.filterStates[st.key] = true;
            renderLegend();
            drawOnce();
          }
        }, [
          h('span.star-dot.' + st.key),
          doc.createTextNode(st.label + ' ' + st.count)
        ]));
      })(states[i]);
    }

    if (activeOn) {
      M.legend.appendChild(h('button.star-filter-clear', {
        type: 'button',
        onClick: function () {
          M.filterStates = {};
          renderLegend();
          drawOnce();
        }
      }, '× 清除'));
    }
  }

  function renderKgLegend() {
    if (!M.kgLegend) return;
    clearEl(M.kgLegend);
    var items = [
      { cls: 'is-prereq', label: '前置先修' },
      { cls: 'is-unlock', label: '后续解锁' },
      { cls: 'is-related', label: '横向关联' },
      { cls: 'is-bridge', label: '跨科星桥', glyph: '✦' }
    ];
    var i, it;
    for (i = 0; i < items.length; i += 1) {
      it = items[i];
      M.kgLegend.appendChild(h('span.star-kg-leg-item', [
        h('span.star-kg-dot.' + it.cls, it.glyph || ''),
        doc.createTextNode(it.label)
      ]));
    }
  }

  function syncKgLegend() {
    if (!M.kgLegend) return;
    M.kgLegend.hidden = !(M.graphMode || M.userFocused);
  }

  function syncMinimapDom() {
    if (!M.minimapWrap) return;
    if (M.minimapOpen) M.minimapWrap.classList.remove('is-collapsed');
    else M.minimapWrap.classList.add('is-collapsed');
    var btn = M.minimapWrap.querySelector('.star-minimap-toggle');
    if (btn) {
      btn.textContent = M.minimapOpen ? '−' : '小地图';
      btn.title = M.minimapOpen ? '收起小地图' : '展开小地图';
    }
    if (M.minimapOpen) drawMinimap();
  }

  function togglePopover(mode) {
    M.popoverMode = M.popoverMode === mode ? '' : mode;
    renderHud();
    renderPopover();
  }

  function renderPopover() {
    if (!M.popover) return;
    clearEl(M.popover);
    if (!M.popoverMode) {
      M.popover.hidden = true;
      return;
    }
    M.popover.hidden = false;

    if (M.popoverMode === 'search') {
      var mobQuery = M.searchText || '';
      var mobList = h('div', { style: 'max-height:240px;overflow-y:auto' });
      var mobInput = h('input.star-search-input', {
        type: 'text',
        value: mobQuery,
        placeholder: '输入知识点名称、编号或章名',
        autocomplete: 'off',
        style: 'width:100%;height:36px;padding:0 10px;border:1px solid var(--border);border-radius:8px;background:var(--surface-2);color:var(--text);margin-bottom:8px',
        onInput: function () {
          M.searchText = mobInput.value;
          populateSearchResultsInto(mobList, M.searchText, 0, activateSearchEntry);
        },
        onKeyDown: function (e) {
          if (e.key === 'Enter') {
            var first = buildSearchResults(mobInput.value)[0];
            if (first) activateSearchEntry(first);
          } else if (e.key === 'Escape') {
            togglePopover('');
          }
        }
      });
      populateSearchResultsInto(mobList, mobQuery, 0, activateSearchEntry);
      M.popover.appendChild(h('div.star-popover-head', [
        h('span', '搜索知识点 / 星座'),
        h('button.star-popover-close', {
          type: 'button',
          'aria-label': '关闭浮层',
          onClick: function () { togglePopover(''); }
        }, '×')
      ]));
      M.popover.appendChild(mobInput);
      M.popover.appendChild(mobList);
      win.setTimeout(function () { try { mobInput.focus(); } catch (e) {} }, 10);
      return;
    }

    var isRules = M.popoverMode === 'rules';
    M.popover.appendChild(h('div.star-popover-head', [
      h('span', isRules ? 'ⓘ 点亮规则与客观证据口径' : '⌨ 星图快捷键一览'),
      h('button.star-popover-close', {
        type: 'button',
        'aria-label': '关闭浮层',
        onClick: function () { togglePopover(''); }
      }, '×')
    ]));

    if (isRules) {
      M.popover.appendChild(h('div', [
        h('p', { style: 'margin:0 0 6px' }, '1. 点亮条件（须同时满足）：① 首次独立客观作答 ≥ 2 题；② 首次独立客观正确率 ≥ 50%。'),
        h('p', { style: 'margin:0 0 6px' }, '2. 状态区分：累计 1 题或正确率尚不足 50% 呈「微光」；无首次独立客观作答呈「未点亮」；无现成题库课程呈「待建设」。'),
        h('p', { style: 'margin:0 0 6px' }, '3. 证据边界：主观看题自评（学会了/有疑惑）、阅读讲义、以及触发提示或查看解析后的重做均不产生客观掌握度证据。'),
        h('p', { style: 'margin:0' }, '4. 成就棘轮：一旦点亮即受台账保护，不会因后续复习错题而熄灭。')
      ]));
    } else {
      var items = [
        ['/', '搜索知识点或星座'],
        ['Ctrl+K', '快速聚焦搜索框'],
        ['1–' + subjectList().length, '切换学科星域'],
        ['N', '定位最接近点亮的推荐星'],
        ['F / 0', '复位全景视野'],
        ['[ / ]', '同章上一颗 / 下一颗星'],
        ['L', '开关星名标签'],
        ['G', '开关全景导图脉络'],
        ['M', '切换音效静音'],
        ['+ / -', '放大 / 缩小星图'],
        ['方向键', '平移视野'],
        ['?', '打开 / 关闭本帮助'],
        ['Esc', '按序关闭浮层 / 退出全屏']
      ];
      var grid = h('div.star-kbd-grid');
      var i;
      for (i = 0; i < items.length; i += 1) {
        grid.appendChild(h('div.star-kbd-item', [
          h('kbd', items[i][0]),
          h('span', items[i][1])
        ]));
      }
      M.popover.appendChild(grid);
    }
  }

  function renderMobileBar() {
    if (!M.mobileBar) return;
    clearEl(M.mobileBar);
    var subs = subjectList();
    var i;
    for (i = 0; i < subs.length; i += 1) {
      (function (sid) {
        var meta = subjMeta(sid);
        M.mobileBar.appendChild(h('button.star-mobile-subj' + (sid === M.subject ? '.active' : ''), {
          type: 'button',
          onClick: function () { if (sid !== M.subject) switchSubject(sid); }
        }, meta.short));
      })(subs[i]);
    }
    M.mobileBar.appendChild(h('button.star-mobile-act', {
      type: 'button',
      title: '搜索知识点',
      'aria-label': '搜索知识点',
      onClick: function () { togglePopover('search'); }
    }, '⌕'));
    M.mobileBar.appendChild(h('button.star-mobile-act', {
      type: 'button',
      title: M.drawerOpen ? '收起底部面板' : '展开底部面板',
      'aria-label': '切换底部面板',
      'aria-pressed': M.drawerOpen ? 'true' : 'false',
      onClick: function () { setDrawerOpen(!M.drawerOpen); }
    }, '☰'));
  }

  function setDrawerOpen(open) {
    M.drawerOpen = !!open;
    if (M.panel) {
      if (M.drawerOpen) M.panel.classList.add('drawer-open');
      else M.panel.classList.remove('drawer-open');
    }
    renderMobileBar();
  }

  /* ======================================================================
     右侧操作栏 aside.star-panel（下一步 / 星座 / 详情）
     ====================================================================== */
  function makeHeroMetricRows(samples, accuracy) {
    var seg1 = h('span.star-seg' + (samples >= 1 ? '.filled' : ''));
    var seg2 = h('span.star-seg' + (samples >= 2 ? '.filled' : ''));
    var accPct = accuracy != null ? clamp(accuracy, 0, 100) : 0;
    return [
      h('div.star-metric-row', [
        h('span', '独立作答'),
        h('div.star-seg-bar', [seg1, seg2]),
        h('b', samples + '/2')
      ]),
      h('div.star-metric-row', [
        h('span', '首次正确率'),
        h('div.star-acc-bar', [
          h('div.star-acc-fill', { style: 'width:' + accPct + '%' }),
          h('div.star-acc-mark', { title: '50% 点亮阈值' })
        ]),
        h('b', samples > 0 && accuracy != null ? (accuracy + '%') : '—')
      ])
    ];
  }

  function renderStarListItem(item, btnLabel, dotCls) {
    return h('div.star-near-item', [
      h('span.star-dot.' + dotCls),
      h('div.star-near-text', {
        onClick: function () {
          selectStar(item.kid, { focusMode: 'zoom', switchTab: true, playTap: true });
        }
      }, [
        h('b', item.title),
        h('small', item.need || item.chapterTitle || item.kid)
      ]),
      h('button.star-mini-go', {
        type: 'button',
        onClick: function (e) {
          e.stopPropagation();
          openCourse(item);
        }
      }, btnLabel)
    ]);
  }

  function renderNextTab() {
    var frag = doc.createDocumentFragment();
    var targets = collectTargets();
    var c = (M.view && M.view.counts) || getSubjectCounts(M.subject);
    var hero = targets.hero;

    if (!hero) {
      if (c.active === 0) {
        frag.appendChild(h('div.star-hero', [
          h('div.star-hero-title', '当前学科暂无可点亮课程'),
          h('div.star-hero-sub', '已收录课程均处于待建设状态，可切换顶部学科查看其他星域。')
        ]));
      } else {
        frag.appendChild(h('div.star-hero', [
          h('div.star-hero-head', [
            h('span.star-hero-tag', '✦ 满星达成'),
            h('span.star-hero-hint', c.lit + ' / ' + c.active + ' 已点亮')
          ]),
          h('div.star-hero-title', subjMeta(M.subject).name + '星域已全部点亮！'),
          h('div.star-hero-sub', '所有活跃知识点均已达到首次独立作答 ≥ 2 题且正确率 ≥ 50%。'),
          h('div.star-hero-actions', [
            h('button.star-go', { type: 'button', onClick: replayCelebration }, '✦ 重放星域庆典')
          ])
        ]));
      }
      return frag;
    }

    var heroChildren = [
      h('div.star-hero-head', [
        h('span.star-hero-tag', hero.state === 'glimmer' ? '最接近点亮' : '按课程顺序推荐'),
        h('span.star-hero-hint', hero.need || '')
      ]),
      h('div.star-hero-title', hero.title),
      h('div.star-hero-sub', [
        hero.kid,
        hero.chapterTitle ? (hero.chapterTitle + (hero.sectionTitle ? ' / ' + hero.sectionTitle : '')) : hero.sectionTitle
      ].filter(Boolean).join(' · '))
    ];
    var mRows = makeHeroMetricRows(hero.samples, hero.accuracy);
    heroChildren.push(mRows[0], mRows[1]);
    heroChildren.push(h('div.star-hero-actions', [
      h('button.star-go', { type: 'button', onClick: function () { openCourse(hero); } }, '去点亮'),
      h('button.star-locate-btn', {
        type: 'button',
        onClick: function () {
          selectStar(hero.kid, { focusMode: 'zoom', switchTab: false, playTap: true });
        }
      }, '◎ 定位')
    ]));
    frag.appendChild(h('div.star-hero', heroChildren));

    var nearList = hero.state === 'glimmer' ? targets.glimmer.slice(1) : targets.glimmer;
    if (nearList.length) {
      frag.appendChild(h('div.star-section-head', '差一点就点亮（' + nearList.length + '）'));
      var shown = M.showAllNear ? nearList : nearList.slice(0, 4);
      var nearWrap = h('div.star-near-list');
      var i;
      for (i = 0; i < shown.length; i += 1) {
        nearWrap.appendChild(renderStarListItem(shown[i], '去点亮', 'glimmer'));
      }
      frag.appendChild(nearWrap);
      if (nearList.length > 4) {
        frag.appendChild(h('button.star-more-btn', {
          type: 'button',
          onClick: function () {
            M.showAllNear = !M.showAllNear;
            renderPanelBody();
          }
        }, M.showAllNear ? '收起列表' : '查看全部 ' + nearList.length + ' 颗微光星'));
      }
    }

    var darkList = hero.state === 'dark' ? targets.dark.slice(1, 4) : targets.dark.slice(0, 3);
    if (darkList.length) {
      frag.appendChild(h('div.star-section-head', '按课程顺序 · 下一颗新星'));
      var darkWrap = h('div.star-next-dark');
      var j;
      for (j = 0; j < darkList.length; j += 1) {
        darkWrap.appendChild(renderStarListItem(darkList[j], '去学习', 'dark'));
      }
      frag.appendChild(darkWrap);
    }

    return frag;
  }

  function chapterGlimmerCount(ch) {
    var cnt = 0, j, k, sec, s;
    for (j = 0; j < (ch.sections || []).length; j += 1) {
      sec = ch.sections[j];
      for (k = 0; k < (sec.stars || []).length; k += 1) {
        s = sec.stars[k];
        if (s.state === 'glimmer') cnt += 1;
      }
    }
    return cnt;
  }

  function renderChaptersTab() {
    var frag = doc.createDocumentFragment();
    frag.appendChild(h('div.star-ch-sort', [
      h('button.star-sort-btn' + (M.chSort === 'order' ? '.active' : ''), {
        type: 'button',
        onClick: function () { M.chSort = 'order'; renderPanelBody(); }
      }, '课程顺序'),
      h('button.star-sort-btn' + (M.chSort === 'progress' ? '.active' : ''), {
        type: 'button',
        onClick: function () { M.chSort = 'progress'; renderPanelBody(); }
      }, '完成度')
    ]));

    var chapters = (M.view && M.view.chapters) || [];
    var rows = [];
    var i;
    for (i = 0; i < chapters.length; i += 1) {
      rows.push({ ch: chapters[i], origIdx: i, glim: chapterGlimmerCount(chapters[i]) });
    }
    if (M.chSort === 'progress') {
      rows.sort(function (a, b) {
        var ra = a.ch.counts.active > 0 ? a.ch.counts.lit / a.ch.counts.active : -1;
        var rb = b.ch.counts.active > 0 ? b.ch.counts.lit / b.ch.counts.active : -1;
        if (rb !== ra) return rb - ra;
        if (b.glim !== a.glim) return b.glim - a.glim;
        return a.origIdx - b.origIdx;
      });
    }

    var list = h('div.star-ch-list');
    for (i = 0; i < rows.length; i += 1) {
      (function (r) {
        var ch = r.ch;
        var act = ch.counts.active;
        var litPct = act > 0 ? (ch.counts.lit * 100 / act) : 0;
        var glimPct = act > 0 ? (r.glim * 100 / act) : 0;
        var isAct = M.activeChapterId === ch.id;
        var cls = 'div.star-ch-item' + (isAct ? '.active' : '') + (ch.counts.complete ? '.complete' : '');
        var item = h(cls, {
          dataset: { chapterId: ch.id },
          title: '单击定位星座，双击放大查看',
          onClick: function () {
            M.activeChapterId = ch.id;
            flyToCluster(ch.id, false);
            renderPanelBody();
          },
          onDblClick: function () {
            M.activeChapterId = ch.id;
            flyToCluster(ch.id, true);
            renderPanelBody();
          }
        }, [
          h('div.star-ch-idx', ch.counts.complete ? '✦' : String(r.origIdx + 1)),
          h('div.star-ch-main', [
            h('div.star-ch-head', [
              h('span', ch.title),
              h('span', act > 0 ? (ch.counts.lit + '/' + act) : '待建设')
            ]),
            h('div.star-ch-bar', [
              h('div.star-ch-bar-lit', { style: 'width:' + litPct.toFixed(1) + '%' }),
              h('div.star-ch-bar-glim', { style: 'width:' + glimPct.toFixed(1) + '%' })
            ])
          ])
        ]);
        list.appendChild(item);
      })(rows[i]);
    }
    frag.appendChild(list);
    return frag;
  }

  function findStarContext(kid) {
    var chapters = (M.view && M.view.chapters) || [];
    var i, j, k;
    for (i = 0; i < chapters.length; i += 1) {
      var ch = chapters[i];
      var flat = [];
      var targetSec = null;
      var pos = -1;
      for (j = 0; j < (ch.sections || []).length; j += 1) {
        var sec = ch.sections[j];
        for (k = 0; k < (sec.stars || []).length; k += 1) {
          if (sec.stars[k].kid === kid) {
            pos = flat.length;
            targetSec = sec;
          }
          flat.push(sec.stars[k]);
        }
      }
      if (pos >= 0) {
        return { chapter: ch, section: targetSec, chapterStars: flat, pos: pos };
      }
    }
    return { chapter: null, section: null, chapterStars: [], pos: -1 };
  }

  function readStarEvidence(sid, kid) {
    if (!global.Mastery || !Mastery.evidence) return [];
    var all = Mastery.evidence() || [];
    var out = [], i, ev;
    for (i = 0; i < all.length; i += 1) {
      ev = all[i];
      if (ev && ev.subject === sid && ev.kid === kid) out.push(ev);
    }
    out.sort(function (a, b) {
      return String(b.at || '').localeCompare(String(a.at || ''));
    });
    return out;
  }

  function renderDetailTab() {
    var targets = collectTargets();
    var fallbackKid = (targets.hero && targets.hero.kid) ||
      (targets.firstActive && targets.firstActive.kid) ||
      (M.starsArr[0] && M.starsArr[0].info.kid) || '';
    var targetKid = (M.selected && M.infoMap[M.selected]) ? M.selected : fallbackKid;

    if (!targetKid) {
      return h('div.star-detail', [
        h('div.star-detail-meta', '当前学科暂无知识点星点，请切换学科查看。')
      ]);
    }

    var d = (global.StarMap && StarMap.detail) ? StarMap.detail(M.subject, targetKid) : M.infoMap[targetKid];
    var ctx = findStarContext(targetKid);
    var chStars = ctx.chapterStars;
    var evs = readStarEvidence(d.subject, d.kid);
    var latestEv = evs[0] || null;
    var posObj = M.view && M.view.layout && M.view.layout.stars && M.view.layout.stars[d.kid];
    var stMeta = STATE_INFO[d.state] || STATE_INFO.dark;

    var prevKid = chStars.length > 1 ? chStars[(ctx.pos - 1 + chStars.length) % chStars.length].kid : '';
    var nextKid = chStars.length > 1 ? chStars[(ctx.pos + 1) % chStars.length].kid : '';

    var wrap = h('div.star-detail');

    if (!M.selected || M.selected !== d.kid) {
      wrap.appendChild(h('div.star-detail-need', '未点选星点 · 当前预览推荐目标（点击画布星点切换）'));
    }

    wrap.appendChild(h('div.star-detail-nav', [
      h('button.star-nav-btn', {
        type: 'button',
        disabled: !prevKid,
        onClick: function () {
          if (prevKid) selectStar(prevKid, { focusMode: 'zoom', switchTab: true, playTap: true });
        }
      }, '‹ 上一颗'),
      h('span.star-nav-pos', chStars.length ? ('本章 ' + (ctx.pos + 1) + ' / ' + chStars.length) : '1 / 1'),
      h('button.star-nav-btn', {
        type: 'button',
        disabled: !nextKid,
        onClick: function () {
          if (nextKid) selectStar(nextKid, { focusMode: 'zoom', switchTab: true, playTap: true });
        }
      }, '下一颗 ›')
    ]));

    wrap.appendChild(h('div.star-detail-head', [
      h('h3', d.title || d.kid),
      h('span.star-tip-state.' + d.state, stMeta.label)
    ]));

    wrap.appendChild(h('div.star-detail-meta',
      d.kid + (d.chapterTitle ? ' · ' + d.chapterTitle : '') + (d.sectionTitle ? ' / ' + d.sectionTitle : '')
    ));

    if (d.active) {
      var cond1Ok = d.samples >= 2;
      var cond2Ok = d.accuracy != null && d.accuracy >= 50;
      var accPct = d.accuracy != null ? clamp(d.accuracy, 0, 100) : 0;
      wrap.appendChild(h('div.star-cond-card', [
        h('div.star-cond-head', [
          h('span', '点亮条件'),
          h('span', d.state === 'lit' ? '✦ 已达成（棘轮保护）' : (d.need || ''))
        ]),
        h('div.star-cond-row', [
          h('span.star-check' + (cond1Ok ? '.done' : ''), cond1Ok ? '✓' : ''),
          h('span', '首次独立客观作答 ≥ 2 题'),
          h('b', d.samples + '/2'),
          h('div.star-seg-bar', [
            h('span.star-seg' + (d.samples >= 1 ? '.filled' : '')),
            h('span.star-seg' + (d.samples >= 2 ? '.filled' : ''))
          ])
        ]),
        h('div.star-cond-row', [
          h('span.star-check' + (cond2Ok ? '.done' : ''), cond2Ok ? '✓' : ''),
          h('span', '首次独立正确率 ≥ 50%'),
          h('b', d.samples > 0 && d.accuracy != null ? (d.accuracy + '%') : '—'),
          h('div.star-acc-bar', [
            h('div.star-acc-fill', { style: 'width:' + accPct + '%' }),
            h('div.star-acc-mark', { title: '50% 阈值' })
          ])
        ])
      ]));
    } else {
      wrap.appendChild(h('div.star-cond-card', [
        h('div.star-cond-head', '待建设课程'),
        h('div.star-detail-meta', '该课程暂未配置活跃题库，不计入点亮分母。')
      ]));
    }

    wrap.appendChild(h('div.star-detail-rows', [
      h('div.star-detail-row', [h('span', '学习状态'), h('b', d.learningState || '未学')]),
      h('div.star-detail-row', [h('span', '客观证据'), h('b', d.samples + ' 题（对 ' + d.correct + '）')]),
      h('div.star-detail-row', [h('span', '最近作答'), h('b', latestEv ? fmtDate(latestEv.at) : '暂无')]),
      h('div.star-detail-row', [h('span', '点亮时间'), h('b', d.celebratedAt ? fmtDate(d.celebratedAt) : (d.state === 'lit' ? '已点亮' : '未点亮'))])
    ]));

    /* 跨学科星桥卡片（方案 C） */
    var relData = (global.StarMap && StarMap.relations)
      ? (StarMap.relations(M.subject, d.kid) || { prereqs: [], unlocks: [], related: [], crossSubject: [] })
      : { prereqs: [], unlocks: [], related: [], crossSubject: [] };

    if (relData.crossSubject && relData.crossSubject.length) {
      var bIdx;
      for (bIdx = 0; bIdx < relData.crossSubject.length; bIdx += 1) {
        (function (link) {
          var targetMeta = subjMeta(link.targetSubject);
          var dirLabel = link.direction === 'incoming' ? '前置溯源' : (link.direction === 'outgoing' ? '迁移应用' : '互文联动');
          var bridgeChildren = [
            h('div.star-bridge-head', [
              h('span.star-bridge-badge', '✦ 跨学科星桥 · ' + dirLabel),
              h('span.star-bridge-target', targetMeta.name + '星域')
            ]),
            h('div.star-bridge-title', link.title || link.targetTitle || link.targetKid)
          ];
          if (link.reason) {
            bridgeChildren.push(h('div.star-bridge-reason', link.reason));
          }
          bridgeChildren.push(h('div.star-bridge-foot', [
            h('span.star-bridge-target-name', [
              h('span.star-dot.' + (link.state || 'dark')),
              h('span', targetMeta.name + ' · ' + (link.targetTitle || link.targetKid))
            ]),
            h('button.star-bridge-go', {
              type: 'button',
              onClick: function () {
                M.chipAnchorKid = '';
                if (link.targetSubject && link.targetSubject !== M.subject) {
                  switchSubject(link.targetSubject);
                }
                selectStar(link.targetKid, { focusMode: 'zoom', switchTab: true, playTap: true });
              }
            }, '前往' + targetMeta.name + '星图 →')
          ]));
          wrap.appendChild(h('div.star-bridge-card', bridgeChildren));
        })(relData.crossSubject[bIdx]);
      }
    }

    /* 知识图谱脉络卡片（前置先修 / 进阶解锁 / 横向关联，悬停实时预览连线） */
    var pList = relData.prereqs || [];
    var uList = relData.unlocks || [];
    var rList = relData.related || [];
    var kgTotal = pList.length + uList.length + rList.length;
    var kgCard = h('div.star-kg-card', [
      h('div.star-kg-head', [
        h('span', '知识脉络 · ' + kgTotal + ' 条关联'),
        h('span', kgTotal ? '悬停预览星轨' : '暂无同科连接')
      ])
    ]);

    function appendKgGroup(key, clsType, labelText, list) {
      if (!list || !list.length) return;
      var expanded = !!M.kgExpand[key];
      var limit = expanded ? list.length : Math.min(12, list.length);
      var chipsBox = h('div.star-kg-chips');
      var idx;
      for (idx = 0; idx < limit; idx += 1) {
        (function (rel) {
          var chipParts = [
            h('span.star-dot.' + (rel.state || 'dark')),
            h('span.star-kg-chip-title', rel.title || rel.kid)
          ];
          if (rel.crossChapter) {
            chipParts.push(h('span.star-kg-cross', '跨章'));
          }
          chipsBox.appendChild(h('button.star-kg-chip.' + clsType, {
            type: 'button',
            title: (rel.title || rel.kid) + (rel.crossChapter ? '（跨章：' + (rel.chapterTitle || '') + '）' : '') + ' · 点击定位',
            onMouseEnter: function () {
              M.hover = rel.kid;
              M.chipAnchorKid = d.kid;
              updateTooltip(0, 0);
              requestRedraw();
            },
            onMouseLeave: function () {
              if (M.chipAnchorKid === d.kid && M.hover === rel.kid) {
                M.hover = '';
                M.chipAnchorKid = '';
                requestRedraw();
              } else if (M.chipAnchorKid === d.kid) {
                M.chipAnchorKid = '';
              }
            },
            onClick: function () {
              M.chipAnchorKid = '';
              selectStar(rel.kid, { focusMode: 'zoom', switchTab: true, playTap: true });
            }
          }, chipParts));
        })(list[idx]);
      }
      var grp = h('div.star-kg-group', [
        h('div.star-kg-group-label.' + clsType, labelText + '（' + list.length + '）'),
        chipsBox
      ]);
      if (list.length > 12) {
        grp.appendChild(h('button.star-more-btn', {
          type: 'button',
          onClick: function () {
            M.kgExpand[key] = !expanded;
            renderPanelBody();
          }
        }, expanded ? '收起部分' : ('展开全部 ' + list.length + ' 项（+' + (list.length - limit) + '）')));
      }
      kgCard.appendChild(grp);
    }

    if (kgTotal > 0) {
      appendKgGroup('prereq', 'is-prereq', '← 前置先修', pList);
      appendKgGroup('unlock', 'is-unlock', '→ 进阶解锁', uList);
      appendKgGroup('related', 'is-related', '↔ 关联拓展', rList);
    } else {
      kgCard.appendChild(h('div.star-detail-meta', '该知识点暂未登记同科先修或横向关联。'));
    }
    wrap.appendChild(kgCard);

    /* 同节星链：.star-chain-step 与 .star-chain-line 平级 */
    if (ctx.section && ctx.section.stars && ctx.section.stars.length) {
      var chain = h('div.star-chain');
      var i, secStars = ctx.section.stars;
      for (i = 0; i < secStars.length; i += 1) {
        (function (idx, st) {
          if (idx > 0) {
            var prevSt = secStars[idx - 1];
            var litEdge = prevSt.state === 'lit' || st.state === 'lit';
            chain.appendChild(h('span.star-chain-line' + (litEdge ? '.lit' : '')));
          }
          var cls = 'button.star-chain-node.' + st.state + (st.kid === d.kid ? '.current' : '');
          chain.appendChild(h('div.star-chain-step', [
            h(cls, {
              type: 'button',
              title: st.title + '（' + (STATE_INFO[st.state] ? STATE_INFO[st.state].label : st.state) + '）',
              onClick: function () {
                selectStar(st.kid, { focusMode: 'zoom', switchTab: true, playTap: true });
              }
            }),
            h('span', st.title || st.kid)
          ]));
        })(i, secStars[i]);
      }
      wrap.appendChild(h('div.star-chain-wrap', [
        h('div.star-section-head', '同节星链 · ' + (ctx.section.title || '')),
        chain
      ]));
    }

    /* 只读首次独立作答记录 */
    var attWrap = h('div.star-attempts-wrap', [
      h('div.star-section-head', '首次独立客观作答记录（只读 · ' + evs.length + '）')
    ]);
    if (!evs.length) {
      attWrap.appendChild(h('div.star-detail-meta', '暂无首次独立客观作答证据。'));
    } else {
      var lim = Math.min(6, evs.length);
      var k;
      for (k = 0; k < lim; k += 1) {
        var ev = evs[k];
        var qTitle = (ev.q && (ev.q.stem || ev.q.prompt || ev.q.title || ev.q.id || ev.q.question_id)) || ('作答样本 #' + (k + 1));
        qTitle = String(qTitle).replace(/\s+/g, ' ');
        attWrap.appendChild(h('div.star-attempt-row', [
          h('span', fmtDate(ev.at).slice(5)),
          h('span', qTitle),
          h('span.' + (ev.correct ? 'ok' : 'bad'), ev.correct ? '✓ 对' : '✗ 错')
        ]));
      }
    }
    wrap.appendChild(attWrap);

    var detailActions = [];
    if (d.active) {
      var goText = d.state === 'lit' ? '去学习巩固' : '去点亮这颗星';
      detailActions.push(h('button.star-go', { type: 'button', onClick: function () { openCourse(d); } }, goText));
    }
    detailActions.push(h('button.star-locate-btn', {
      type: 'button',
      onClick: function () {
        if (posObj) {
          M.selected = d.kid;
          flyTo(posObj.x, posObj.y, Math.max(M.cam.s, M.cam.fit * 2.0, 1.4));
          spawnTapRipple(posObj);
        }
      }
    }, '◎ 定位'));
    wrap.appendChild(h('div.star-detail-actions', detailActions));

    return wrap;
  }

  function renderPanelTabs() {
    if (!M.panelTabs) return;
    clearEl(M.panelTabs);
    var c = (M.view && M.view.counts) || getSubjectCounts(M.subject);

    M.panelTabs.appendChild(h('button.star-panel-tab' + (M.tab === 'next' ? '.active' : ''), {
      type: 'button',
      onClick: function () {
        M.tab = 'next';
        renderPanelTabs();
        renderPanelBody();
      }
    }, '下一步'));

    M.panelTabs.appendChild(h('button.star-panel-tab' + (M.tab === 'chapters' ? '.active' : ''), {
      type: 'button',
      onClick: function () {
        M.tab = 'chapters';
        renderPanelTabs();
        renderPanelBody();
      }
    }, [
      doc.createTextNode('星座 '),
      h('span.star-tab-badge', c.chaptersComplete + '/' + c.chaptersActive)
    ]));

    var detailChildren = [doc.createTextNode('详情')];
    if (M.selected) detailChildren.push(h('span.star-tab-dot'));
    M.panelTabs.appendChild(h('button.star-panel-tab' + (M.tab === 'detail' ? '.active' : ''), {
      type: 'button',
      onClick: function () {
        if (M.tab !== 'detail') M.prevTab = M.tab;
        M.tab = 'detail';
        if (M.selected) M.userFocused = true;
        renderPanelTabs();
        renderPanelBody();
        syncKgLegend();
        drawOnce();
      }
    }, detailChildren));
  }

  function renderPanelBody() {
    if (!M.panelBody) return;
    clearEl(M.panelBody);
    if (M.tab === 'chapters') M.panelBody.appendChild(renderChaptersTab());
    else if (M.tab === 'detail') M.panelBody.appendChild(renderDetailTab());
    else M.panelBody.appendChild(renderNextTab());
  }

  function renderPanelFoot() {
    if (!M.panelFoot) return;
    clearEl(M.panelFoot);
    M.panelFoot.appendChild(h('button.star-foot-btn', {
      type: 'button',
      onClick: function () { togglePopover('rules'); }
    }, 'ⓘ 点亮规则与证据口径'));
    M.panelFoot.appendChild(h('button.star-foot-btn', {
      type: 'button',
      onClick: function () { togglePopover('keys'); }
    }, '快捷键 ?'));
  }

  /* ======================================================================
     局部刷新 refreshHud()（实时点亮时不重建 Canvas 与搜索框）
     ====================================================================== */
  function refreshHud() {
    loadSubjectData(M.subject);
    if (M.cmdbar && M.cmdbar._refreshSubjects) {
      M.cmdbar._refreshSubjects(M.subject);
    }
    renderHud();
    renderCanvasTools();
    renderLegend();
    renderMobileBar();
    renderPanelTabs();
    renderPanelBody();
    syncKgLegend();
    drawMinimap();
    drawOnce();
  }

  function switchSubject(sid) {
    if (!sid || sid === M.subject) return;
    if (M.celTimer) {
      win.clearTimeout(M.celTimer);
      M.celTimer = 0;
    }
    M.subject = sid;
    M.selected = '';
    M.hover = '';
    M.hoverCluster = '';
    M.chipAnchorKid = '';
    M.userFocused = false;
    M.kgExpand = {};
    M.activeChapterId = '';
    M.filterStates = {};
    M.showAllNear = false;
    M.cel = null;
    M.queue = [];
    M.parts = [];
    M.rings = [];
    M.shocks = [];
    M.bg = null;
    if (M.popoverMode) {
      M.popoverMode = '';
      renderPopover();
    }
    if (M.tab === 'detail') M.tab = 'next';
    M.minimapUserSet = false;
    loadSubjectData(sid);
    refreshHud();
    syncMinimapDom();
    fitCamera(true);
    drawOnce();

    var pending = consumePendingKids(sid);
    if (pending.length) {
      M.celTimer = win.setTimeout(function () {
        M.celTimer = 0;
        if (!M.canvas || !doc.body || !doc.body.contains(M.canvas)) {
          detach();
          return;
        }
        enqueueOrCelebrate(pending);
      }, 320);
    }
  }

  /* ======================================================================
     画布与舞台事件（命中测试、悬浮提示、拖拽缩放、小地图、快捷键）
     ====================================================================== */
  function hitTestStar(sx, sy) {
    var lay = M.view && M.view.layout;
    if (!lay || !lay.stars) return '';
    var bestKid = '', bestD = 16;
    var i, item, p, dx, dy, d;
    for (i = 0; i < M.starsArr.length; i += 1) {
      item = M.starsArr[i];
      p = toScreen(item.pos.x, item.pos.y);
      dx = p.x - sx;
      dy = p.y - sy;
      d = Math.sqrt(dx * dx + dy * dy);
      if (d < bestD) {
        bestD = d;
        bestKid = item.info.kid;
      }
    }
    return bestKid;
  }

  function hitTestClusterLabel(sx, sy) {
    var i, b;
    for (i = 0; i < M.clusterLabelBoxes.length; i += 1) {
      b = M.clusterLabelBoxes[i];
      if (sx >= b.x1 && sx <= b.x2 && sy >= b.y1 && sy <= b.y2) return b.id;
    }
    return '';
  }

  function hitTestClusterBody(wx, wy) {
    var lay = M.view && M.view.layout;
    if (!lay || !lay.clusters) return '';
    var i, cl, dx, dy;
    for (i = 0; i < lay.clusters.length; i += 1) {
      cl = lay.clusters[i];
      dx = wx - cl.cx;
      dy = wy - cl.cy;
      if (dx * dx + dy * dy <= (cl.r + 24) * (cl.r + 24)) return cl.id;
    }
    return '';
  }

  function updateTooltip(sx, sy) {
    if (!M.tip) return;
    if (!M.hover || M.chipAnchorKid || M.dragging || !M.infoMap[M.hover]) {
      M.tip.hidden = true;
      M.tipKid = '';
      return;
    }
    var tipKey = String(M.dataVer || 0) + '|' + M.hover;
    if (M.tipKid !== tipKey) {
      M.tipKid = tipKey;
      var info = M.infoMap[M.hover];
      var stMeta = STATE_INFO[info.state] || STATE_INFO.dark;
      clearEl(M.tip);
      M.tip.appendChild(h('div.star-tip-title', info.title || info.kid));
      M.tip.appendChild(h('span.star-tip-state.' + info.state, stMeta.label));
      M.tip.appendChild(h('div.star-tip-meta', [info.chapterTitle, info.sectionTitle].filter(Boolean).join(' · ') || info.kid));
      M.tip.appendChild(h('div.star-tip-need',
        info.need || (info.state === 'lit' ? ('首次独立 ' + info.samples + ' 题 · 正确率 ' + info.accuracy + '%') : '待建设')
      ));
      var pArr = M.adjPrereq[M.hover] || [];
      var uArr = M.adjUnlock[M.hover] || [];
      var rArr = M.adjRelated[M.hover] || [];
      var lay = M.view && M.view.layout;
      var brArr = (lay && lay.crossBridges && lay.crossBridges[M.hover]) || [];
      var kgParts = [];
      if (pArr.length || uArr.length || rArr.length) {
        kgParts.push('前置 ' + pArr.length + ' · 延伸 ' + uArr.length + ' · 关联 ' + rArr.length);
      }
      if (brArr.length) {
        kgParts.push('✦ 跨科星桥 ×' + brArr.length);
      }
      if (kgParts.length) {
        M.tip.appendChild(h('div.star-tip-kg', kgParts.join(' · ')));
      }
    }
    M.tip.hidden = false;
    var left = clamp(sx + 16, 10, Math.max(10, M.w - 240));
    var top = clamp(sy - 14, 10, Math.max(10, M.h - 135));
    M.tip.style.left = left + 'px';
    M.tip.style.top = top + 'px';
  }

  function moveCameraByMinimap(clientX, clientY) {
    if (!M.minimap || !M.minimapBox) return;
    var rect = M.minimap.getBoundingClientRect();
    var mx = clientX - rect.left;
    var my = clientY - rect.top;
    var wx = (mx - M.minimapBox.ox) / M.minimapBox.scale;
    var wy = (my - M.minimapBox.oy) / M.minimapBox.scale;
    M.cam.x = M.cam.tx = wx;
    M.cam.y = M.cam.ty = wy;
    syncActiveChapterByCam();
    requestRedraw();
  }

  function bindStageEvents() {
    var cv = M.canvas;
    if (!cv) return;

    function canvasPt(e) {
      var rect = cv.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    bind(cv, 'mousedown', function (e) {
      if (e.button !== 0) return;
      var pt = canvasPt(e);
      M.dragging = true;
      M.dragMoved = false;
      M.dragStartX = pt.x;
      M.dragStartY = pt.y;
      M.dragCamX = M.cam.x;
      M.dragCamY = M.cam.y;
      if (cv.classList) cv.classList.add('dragging');
      cv.style.cursor = 'grabbing';
    });

    bind(win, 'mousemove', function (e) {
      if (!M.canvas || !doc.body || !doc.body.contains(M.canvas)) {
        detach();
        return;
      }
      if (M.minimapDragging) {
        moveCameraByMinimap(e.clientX, e.clientY);
        return;
      }
      if (M.dragging) {
        var dpt = canvasPt(e);
        var dx = dpt.x - M.dragStartX;
        var dy = dpt.y - M.dragStartY;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) M.dragMoved = true;
        if (M.dragMoved) {
          M.cam.x = M.cam.tx = M.dragCamX - dx / M.cam.s;
          M.cam.y = M.cam.ty = M.dragCamY - dy / M.cam.s;
          M.hover = '';
          M.chipAnchorKid = '';
          updateTooltip(0, 0);
          syncActiveChapterByCam();
          requestRedraw();
        }
        return;
      }
      if (e.target === cv) {
        var pt = canvasPt(e);
        M.chipAnchorKid = '';
        var hk = hitTestStar(pt.x, pt.y);
        var hcl = hk ? '' : hitTestClusterLabel(pt.x, pt.y);
        if (hk !== M.hover || hcl !== M.hoverCluster) {
          M.hover = hk;
          M.hoverCluster = hcl;
          cv.style.cursor = (hk || hcl) ? 'pointer' : 'grab';
          requestRedraw();
        }
        updateTooltip(pt.x, pt.y);
      } else if ((M.hover || M.hoverCluster) && !M.chipAnchorKid) {
        M.hover = '';
        M.hoverCluster = '';
        updateTooltip(0, 0);
        requestRedraw();
      }
    });

    bind(win, 'mouseup', function (e) {
      if (!M.canvas || !doc.body || !doc.body.contains(M.canvas)) {
        detach();
        return;
      }
      if (M.minimapDragging) {
        M.minimapDragging = false;
      }
      if (!M.dragging) return;
      var wasMoved = M.dragMoved;
      M.dragging = false;
      if (M.canvas) {
        if (M.canvas.classList) M.canvas.classList.remove('dragging');
        M.canvas.style.cursor = (M.hover || M.hoverCluster) ? 'pointer' : 'grab';
      }
      if (wasMoved || e.target !== cv) return;

      var pt = canvasPt(e);
      var now = Date.now();
      var hitKid = hitTestStar(pt.x, pt.y);
      if (hitKid) {
        var dblStar = M.lastClickKid === hitKid && (now - M.lastClickAt) < 340;
        M.lastClickAt = now;
        M.lastClickKid = hitKid;
        M.lastClickCluster = '';
        selectStar(hitKid, { focusMode: dblStar ? 'zoom' : 'gentle', switchTab: true, playTap: true });
        return;
      }
      var hitLbl = hitTestClusterLabel(pt.x, pt.y);
      if (hitLbl) {
        M.lastClickAt = now;
        M.lastClickKid = '';
        M.lastClickCluster = hitLbl;
        flyToCluster(hitLbl, true);
        if (M.tab === 'chapters') renderPanelBody();
        return;
      }
      var wp = toWorld(pt.x, pt.y);
      var hitBody = hitTestClusterBody(wp.x, wp.y);
      var dblCluster = hitBody && M.lastClickCluster === hitBody && (now - M.lastClickAt) < 340;
      M.lastClickAt = now;
      M.lastClickKid = '';
      M.lastClickCluster = hitBody;
      if (dblCluster) {
        flyToCluster(hitBody, true);
        if (M.tab === 'chapters') renderPanelBody();
      }
    });

    bind(cv, 'mouseleave', function () {
      if (!M.chipAnchorKid) M.hover = '';
      M.hoverCluster = '';
      updateTooltip(0, 0);
      requestRedraw();
    });

    var wheelAccDelta = 0, wheelLastPt = null, wheelRaf = 0;
    bind(cv, 'wheel', function (e) {
      e.preventDefault();
      if (!e.deltaY) return;
      var scale = e.deltaMode === 1 ? 16 : (e.deltaMode === 2 ? 320 : 1);
      var dyPx = Math.max(-180, Math.min(180, e.deltaY * scale));
      wheelAccDelta += dyPx;
      wheelLastPt = canvasPt(e);
      if (wheelRaf) return;
      var sched = global.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };
      wheelRaf = sched(function () {
        wheelRaf = 0;
        var acc = wheelAccDelta;
        var pt = wheelLastPt;
        wheelAccDelta = 0;
        if (!acc || !pt) return;
        var factor = Math.exp(-acc * 0.0018);
        factor = Math.max(0.65, Math.min(1.55, factor));
        zoomByFactor(factor, pt.x, pt.y);
      });
    }, { passive: false });

    var touchId = null, touchMoved = false, tStartX = 0, tStartY = 0;
    bind(cv, 'touchstart', function (e) {
      if (!e.touches || e.touches.length !== 1) { touchId = null; return; }
      var t = e.touches[0];
      touchId = t.identifier;
      touchMoved = false;
      tStartX = t.clientX;
      tStartY = t.clientY;
      M.dragCamX = M.cam.x;
      M.dragCamY = M.cam.y;
    }, { passive: true });

    bind(cv, 'touchmove', function (e) {
      if (touchId == null || !e.touches || e.touches.length !== 1) return;
      var t = e.touches[0];
      if (t.identifier !== touchId) return;
      var dx = t.clientX - tStartX;
      var dy = t.clientY - tStartY;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) touchMoved = true;
      if (touchMoved) {
        e.preventDefault();
        M.cam.x = M.cam.tx = M.dragCamX - dx / M.cam.s;
        M.cam.y = M.cam.ty = M.dragCamY - dy / M.cam.s;
        syncActiveChapterByCam();
        requestRedraw();
      }
    }, { passive: false });

    bind(cv, 'touchend', function (e) {
      if (touchId == null) return;
      if (!touchMoved && e.changedTouches && e.changedTouches[0]) {
        var rect = cv.getBoundingClientRect();
        var sx = e.changedTouches[0].clientX - rect.left;
        var sy = e.changedTouches[0].clientY - rect.top;
        var kid = hitTestStar(sx, sy);
        if (kid) {
          if (e.cancelable && e.preventDefault) e.preventDefault();
          selectStar(kid, { focusMode: 'gentle', switchTab: true, playTap: true });
        } else {
          var lbl = hitTestClusterLabel(sx, sy);
          if (lbl) {
            if (e.cancelable && e.preventDefault) e.preventDefault();
            flyToCluster(lbl, true);
          }
        }
      }
      touchId = null;
    }, { passive: false });

    bind(cv, 'touchcancel', function () {
      touchId = null;
      touchMoved = false;
    }, { passive: true });

    if (M.minimap) {
      bind(M.minimap, 'mousedown', function (e) {
        e.stopPropagation();
        M.minimapDragging = true;
        moveCameraByMinimap(e.clientX, e.clientY);
      });
      bind(M.minimap, 'touchstart', function (e) {
        if (!e.touches || !e.touches[0]) return;
        e.preventDefault();
        moveCameraByMinimap(e.touches[0].clientX, e.touches[0].clientY);
      }, { passive: false });
      bind(M.minimap, 'touchmove', function (e) {
        if (!e.touches || !e.touches[0]) return;
        e.preventDefault();
        moveCameraByMinimap(e.touches[0].clientX, e.touches[0].clientY);
      }, { passive: false });
    }

    bind(doc, 'mousedown', function (e) {
      if (!M.canvas || !doc.body || !doc.body.contains(M.canvas)) {
        detach();
        return;
      }
      if (M.searchOpen && M.searchWrap && !M.searchWrap.contains(e.target)) {
        closeSearchPop();
      }
    });

    bind(doc, 'keydown', function (e) {
      if (!M.canvas || !doc.body || !doc.body.contains(M.canvas)) {
        detach();
        return;
      }
      if (global.App && App.current && App.current() !== 'mastery') return;

      var target = e.target || {};
      var tag = target.tagName ? String(target.tagName).toUpperCase() : '';
      var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!target.isContentEditable;
      var k = e.key || '';
      var kLow = k.toLowerCase();

      if ((e.ctrlKey || e.metaKey) && kLow === 'k') {
        e.preventDefault();
        if (M.searchInput) {
          M.searchInput.focus();
          M.searchInput.select();
        }
        return;
      }

      if (k === 'Escape') {
        if (M.popoverMode) {
          e.preventDefault();
          togglePopover('');
        } else if (M.searchOpen) {
          e.preventDefault();
          closeSearchPop();
          if (M.searchInput) M.searchInput.blur();
        } else if (hasActiveFilter()) {
          e.preventDefault();
          M.filterStates = {};
          renderLegend();
          drawOnce();
        } else if (M.tab === 'detail') {
          e.preventDefault();
          M.tab = M.prevTab || 'next';
          renderPanelTabs();
          renderPanelBody();
        } else if (M.isFullscreen) {
          e.preventDefault();
          toggleFullscreenStage();
        } else if (M.drawerOpen) {
          e.preventDefault();
          setDrawerOpen(false);
        }
        return;
      }

      if (typing) return;

      if (k === '/') {
        e.preventDefault();
        if (M.searchInput) {
          M.searchInput.focus();
          M.searchOpen = true;
          renderSearchPopContent();
        }
      } else if (k >= '1' && k <= '6') {
        var subs = subjectList();
        var sIdx = parseInt(k, 10) - 1;
        if (subs[sIdx]) {
          e.preventDefault();
          switchSubject(subs[sIdx]);
        }
      } else if (kLow === 'n') {
        e.preventDefault();
        var hero = collectTargets().hero;
        if (hero) selectStar(hero.kid, { focusMode: 'zoom', switchTab: true, playTap: true });
      } else if (kLow === 'f' || k === '0') {
        e.preventDefault();
        fitCamera(false);
      } else if (k === '[') {
        e.preventDefault();
        var curA = M.selected || (collectTargets().hero && collectTargets().hero.kid);
        if (curA && M.prevMap[curA]) {
          selectStar(M.prevMap[curA], { focusMode: 'zoom', switchTab: true, playTap: true });
        }
      } else if (k === ']') {
        e.preventDefault();
        var curB = M.selected || (collectTargets().hero && collectTargets().hero.kid);
        if (curB && M.nextMap[curB]) {
          selectStar(M.nextMap[curB], { focusMode: 'zoom', switchTab: true, playTap: true });
        }
      } else if (kLow === 'l') {
        e.preventDefault();
        M.labels = !M.labels;
        renderCanvasTools();
        drawOnce();
      } else if (kLow === 'g') {
        e.preventDefault();
        M.graphMode = !M.graphMode;
        renderCanvasTools();
        syncKgLegend();
        drawOnce();
      } else if (kLow === 'm') {
        e.preventDefault();
        if (global.StarMap && StarMap.setSound) {
          StarMap.setSound(!StarMap.prefs().sound);
          renderCanvasTools();
        }
      } else if (k === '?' || (e.shiftKey && k === '/')) {
        e.preventDefault();
        togglePopover('keys');
      } else if (k === '+' || k === '=') {
        e.preventDefault();
        zoomByFactor(1.2);
      } else if (k === '-' || k === '_') {
        e.preventDefault();
        zoomByFactor(1 / 1.2);
      } else if (k === 'ArrowLeft') {
        e.preventDefault();
        flyTo(M.cam.tx - 90 / M.cam.s, M.cam.ty, M.cam.ts);
      } else if (k === 'ArrowRight') {
        e.preventDefault();
        flyTo(M.cam.tx + 90 / M.cam.s, M.cam.ty, M.cam.ts);
      } else if (k === 'ArrowUp') {
        e.preventDefault();
        flyTo(M.cam.tx, M.cam.ty - 90 / M.cam.s, M.cam.ts);
      } else if (k === 'ArrowDown') {
        e.preventDefault();
        flyTo(M.cam.tx, M.cam.ty + 90 / M.cam.s, M.cam.ts);
      }
    });
  }

  /* ======================================================================
     生命周期管理：attach / detach / scheduleAttach / 单一 ResizeObserver
     ====================================================================== */
  function detach() {
    if (M.attachTimer) {
      win.clearTimeout(M.attachTimer);
      M.attachTimer = 0;
    }
    if (M.celTimer) {
      win.clearTimeout(M.celTimer);
      M.celTimer = 0;
    }
    if (M.fsTimer) {
      win.clearTimeout(M.fsTimer);
      M.fsTimer = 0;
    }
    if (M.rafId) {
      caf(M.rafId);
      M.rafId = 0;
    }
    if (M.ro && M.ro.disconnect) {
      try { M.ro.disconnect(); } catch (e) {}
    }
    M.ro = null;
    unbindAll();
    M.dragging = false;
    M.dragMoved = false;
    M.minimapDragging = false;
    M.isFullscreen = false;
    M.hover = '';
    M.hoverCluster = '';
    M.chipAnchorKid = '';
    M.tipKid = '';
    M.dirty = false;
    M.cel = null;
    M.queue = [];
    M.parts = [];
    M.rings = [];
    M.shocks = [];
    M.clusterLabelBoxes = [];
    M.labelCacheKey = '';
    M.labelCandidates = null;
    if (M.canvas && M.canvas.classList) M.canvas.classList.remove('dragging');
    if (M.stage && M.stage.classList) M.stage.classList.remove('is-fullscreen');
    M.bg = null;
    M.bgStars = [];
    M.ctx = null;
    M.mctx = null;
    M.canvas = null;
    M.minimap = null;
    M.minimapWrap = null;
    M.minimapBox = null;
    M.stage = null;
    M.root = null;
    M.cmdbar = null;
    M.cmdSubjWrap = null;
    M.searchWrap = null;
    M.searchInput = null;
    M.searchClearBtn = null;
    M.searchKbdEl = null;
    M.searchPop = null;
    M.tip = null;
    M.hud = null;
    M.toolsEl = null;
    M.legend = null;
    M.kgLegend = null;
    M.cornerBr = null;
    M.zoomBar = null;
    M.zoomPctEl = null;
    M.popover = null;
    M.mobileBar = null;
    M.panel = null;
    M.drawerHandle = null;
    M.panelTabs = null;
    M.panelBody = null;
    M.panelFoot = null;
  }

  function attach() {
    if (!M.canvas || !doc.body || !doc.body.contains(M.canvas)) return;
    sizeCanvas();
    fitCamera(true);
    syncMinimapDom();
    drawOnce();
    bindStageEvents();

    if (global.ResizeObserver) {
      M.ro = new ResizeObserver(function () {
        if (!M.canvas || !doc.body || !doc.body.contains(M.canvas)) {
          detach();
          return;
        }
        var oldW = M.w, oldH = M.h;
        sizeCanvas();
        if (Math.abs(M.w - oldW) > 8 || Math.abs(M.h - oldH) > 8) {
          var prevFit = M.cam.fit;
          var wasAtFit = prevFit > 0 && Math.abs(M.cam.s - prevFit) < 0.04;
          fitCamera(wasAtFit);
        }
        drawOnce();
      });
      if (M.stage) M.ro.observe(M.stage);
    } else {
      bind(win, 'resize', function () {
        if (!M.canvas || !doc.body || !doc.body.contains(M.canvas)) {
          detach();
          return;
        }
        sizeCanvas();
        fitCamera(false);
        drawOnce();
      });
    }

    ensureAnimLoop();

    var pending = consumePendingKids(M.subject);
    if (pending.length) {
      M.celTimer = win.setTimeout(function () {
        M.celTimer = 0;
        if (!M.canvas || !doc.body || !doc.body.contains(M.canvas)) {
          detach();
          return;
        }
        enqueueOrCelebrate(pending);
      }, 340);
    }
  }

  function scheduleAttach(attempt) {
    var tries = attempt || 0;
    if (M.attachTimer) {
      win.clearTimeout(M.attachTimer);
      M.attachTimer = 0;
    }
    if (M.canvas && doc.body && doc.body.contains(M.canvas)) {
      attach();
      return;
    }
    if (tries >= 24) return;
    M.attachTimer = win.setTimeout(function () {
      M.attachTimer = 0;
      scheduleAttach(tries + 1);
    }, 24);
  }

  /* ======================================================================
     主入口 render()
     ====================================================================== */
  function render() {
    detach();
    M.searchText = '';
    M.searchOpen = false;
    M.searchIdx = -1;
    M.popoverMode = '';
    M.chipAnchorKid = '';
    M.kgExpand = {};
    M.userFocused = (M.tab === 'detail' && !!M.selected);
    loadSubjectData(M.subject);

    var root = h('div.star-map');
    M.root = root;

    var cmdbar = renderCommandBar({
      view: 'star',
      subject: M.subject,
      searchText: '',
      showSearchPop: true,
      onSubject: switchSubject,
      onToggleView: toggleMainView
    });
    M.cmdbar = cmdbar;
    root.appendChild(cmdbar);

    var stage = h('div.star-stage');
    M.stage = stage;

    var canvas = h('canvas.star-canvas');
    M.canvas = canvas;
    stage.appendChild(canvas);

    var tip = h('div.star-tooltip', { hidden: true });
    M.tip = tip;
    stage.appendChild(tip);

    var hud = h('div.star-hud');
    M.hud = hud;
    stage.appendChild(hud);
    renderHud();

    var toolsEl = h('div.star-canvas-tools');
    M.toolsEl = toolsEl;
    stage.appendChild(toolsEl);
    renderCanvasTools();

    var legend = h('div.star-legend');
    M.legend = legend;
    stage.appendChild(legend);
    renderLegend();

    var kgLegend = h('div.star-kg-legend', { hidden: true, 'aria-label': '知识脉络图例' });
    M.kgLegend = kgLegend;
    stage.appendChild(kgLegend);
    renderKgLegend();
    syncKgLegend();

    var minimapCanvas = h('canvas.star-minimap-canvas');
    M.minimap = minimapCanvas;
    var minimapToggle = h('button.star-minimap-toggle', {
      type: 'button',
      onClick: function (e) {
        e.stopPropagation();
        M.minimapUserSet = true;
        M.minimapOpen = !M.minimapOpen;
        syncMinimapDom();
      }
    }, M.minimapOpen ? '−' : '小地图');
    var minimapWrap = h('div.star-minimap' + (M.minimapOpen ? '' : '.is-collapsed'), [minimapCanvas, minimapToggle]);
    M.minimapWrap = minimapWrap;

    var zoomPct = h('button.star-zoom-pct', {
      type: 'button',
      title: '点击复位全景（F / 0）',
      onClick: function () { fitCamera(false); }
    }, '100%');
    M.zoomPctEl = zoomPct;

    var zoomBar = h('div.star-zoom-bar', [
      h('button.star-zoom-btn', {
        type: 'button',
        title: '缩小（-）',
        'aria-label': '缩小',
        onClick: function () { zoomByFactor(1 / 1.25); }
      }, '−'),
      zoomPct,
      h('button.star-zoom-btn', {
        type: 'button',
        title: '放大（+）',
        'aria-label': '放大',
        onClick: function () { zoomByFactor(1.25); }
      }, '+'),
      h('span.star-zoom-sep'),
      h('button.star-zoom-btn', {
        type: 'button',
        title: '复位全景（F）',
        'aria-label': '复位全景',
        onClick: function () { fitCamera(false); }
      }, '⌂')
    ]);
    M.zoomBar = zoomBar;

    var cornerBr = h('div.star-corner-br', [minimapWrap, zoomBar]);
    M.cornerBr = cornerBr;
    stage.appendChild(cornerBr);

    var popover = h('div.star-popover', { hidden: true });
    M.popover = popover;
    stage.appendChild(popover);

    var mobileBar = h('div.star-mobile-bar');
    M.mobileBar = mobileBar;
    stage.appendChild(mobileBar);
    renderMobileBar();

    var panel = h('aside.star-panel' + (M.drawerOpen ? '.drawer-open' : ''));
    M.panel = panel;

    var drawerHandle = h('button.star-drawer-handle', {
      type: 'button',
      'aria-label': '展开或收起控制面板',
      onClick: function () { setDrawerOpen(!M.drawerOpen); }
    });
    M.drawerHandle = drawerHandle;
    panel.appendChild(drawerHandle);

    var panelTabs = h('div.star-panel-tabs');
    M.panelTabs = panelTabs;
    panel.appendChild(panelTabs);

    var panelBody = h('div.star-panel-body');
    M.panelBody = panelBody;
    panel.appendChild(panelBody);

    var panelFoot = h('div.star-panel-foot');
    M.panelFoot = panelFoot;
    panel.appendChild(panelFoot);

    renderPanelTabs();
    renderPanelBody();
    renderPanelFoot();

    var body = h('div.star-body', [stage, panel]);
    root.appendChild(body);

    scheduleAttach(0);
    return root;
  }

  /* ======================================================================
     模块级单例监听：实时点亮不重建 Canvas，只局部刷新 HUD 与补播庆祝
     ====================================================================== */
  if (global.StarMap && StarMap.onEvent) {
    StarMap.onEvent(function (evt) {
      if (!M.canvas || !doc.body || !doc.body.contains(M.canvas)) return;
      if (evt && evt.type === 'lit') {
        if (evt.subject === M.subject) {
          loadSubjectData(M.subject);
          refreshHud();
          var pending = consumePendingKids(M.subject);
          if (!pending.length && evt.kid) pending = [evt.kid];
          enqueueOrCelebrate(pending);
        } else {
          refreshHud();
        }
      } else {
        refreshHud();
      }
    });
  }

  if (doc && doc.addEventListener) {
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) {
        if (M.rafId) {
          caf(M.rafId);
          M.rafId = 0;
        }
        return;
      }
      if (!M.canvas || !doc.body || !doc.body.contains(M.canvas)) {
        detach();
        return;
      }
      loadSubjectData(M.subject);
      refreshHud();
      var pending = consumePendingKids(M.subject);
      enqueueOrCelebrate(pending);
      ensureAnimLoop();
    });
  }

  /* 唯一对外导出对象 */
  global.StarMapView = {
    render: render,
    renderCommandBar: renderCommandBar,
    setSubject: function (sid) {
      if (sid) M.subject = sid;
    },
    getSubject: function () {
      return M.subject;
    },
    detach: detach
  };
  if (global.PageLifecycle && typeof PageLifecycle.registerPageCleanup === 'function') {
    PageLifecycle.registerPageCleanup('star-map', 'mastery', function () {
      detach();
      var staleBanner = doc && doc.querySelector && doc.querySelector('.star-banner');
      if (staleBanner && staleBanner.parentNode) staleBanner.parentNode.removeChild(staleBanner);
    });
  }
})(window);
