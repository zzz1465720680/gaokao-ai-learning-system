/* ==========================================================================
   star_map.js — 掌握度星图（P2.5 任务 7e + 方案 C 知识图谱星云，docs/25 §7e）
   将掌握度地图升级为「放射状思维导图星云 + 知识关联图谱 + 跨学科星桥」：
   - 章 = 放射状思维导图星云簇（DAG 无环主树 + 螺旋星臂 + 节瓣子星云）
   - 节 = 子星云分瓣（cl.lobes）与同节脉络链
   - 课 = 星（携带 depth / hub / level / parentKid / hasCrossBridge 元数据）
   点亮口径（用户 2026-11-14 决策）：>=2 条首次独立客观证据 且 正确率 >=50%；
   证据聚合完全复用 Mastery.evidence / Mastery.summarize（docs/20 B2 口径不变）。
   点亮是成就棘轮：celebrated 台账一旦记录永不熄灭，后续正确率稀释不熄星。
   活跃星 = UNIFIED_LESSONS.lessons[kid]（已重写新课）；骨架内其余旧课为休眠占位，
   课程重写进入 lessons 后自动原位激活。计数分母只算活跃星。
   本模块纯逻辑 + 持久化，不碰 DOM；严格纯 ES5 IIFE。
   watcher 挂 Store.subscribe：廉价指纹闸门 + 同栈防重入 + 防抖 save()（禁 save(true)）。
   ========================================================================== */
(function (global) {
  'use strict';

  var BASE_SIDS = ['english', 'math', 'physics', 'chemistry', 'biology'];
  function activeSubjectIds() {
    var list = BASE_SIDS.slice();
    var reg = global.Subjects && global.Subjects.registry;
    if (reg) {
      if (reg.chinese && reg.chinese.enabled) list.push('chinese');
      return list;
    }
    var u = global.UNIFIED_LESSONS;
    if (global.CHINESE_CONTENT || (u && u.curriculum && u.curriculum.chinese)) {
      list.push('chinese');
    }
    return list;
  }

  /* ---------------- 确定性哈希与 PRNG（布局可复现，禁 Math.random） ---------------- */
  function hash32(str) {
    var n = 2166136261;
    var s = String(str || '');
    for (var i = 0; i < s.length; i += 1) {
      n ^= s.charCodeAt(i);
      n = Math.imul(n, 16777619);
    }
    return n >>> 0;
  }

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function pairKey(a, b) {
    return a < b ? (a + '|' + b) : (b + '|' + a);
  }

  /* ---------------- 容器访问（每次从 Store.get() 读，不做模块缓存） ---------------- */
  function plainObject(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }

  function sm() {
    var S = global.Store.get();
    if (!plainObject(S.starMap)) S.starMap = { version: 1, celebrated: {}, pending: {}, prefs: { sound: true } };
    var c = S.starMap;
    if (!plainObject(c.celebrated)) c.celebrated = {};
    if (!plainObject(c.pending)) c.pending = {};
    if (!plainObject(c.prefs)) c.prefs = { sound: true };
    if (typeof c.prefs.sound !== 'boolean') c.prefs.sound = true;
    return c;
  }

  /* ---------------- 活跃星判定 ---------------- */
  function isActive(sid, kid) {
    var u = global.UNIFIED_LESSONS;
    var l = u && u.lessons && u.lessons[kid];
    return !!(l && typeof l === 'object' && (!sid || l.subject === sid));
  }

  function titleOf(sid, kid) {
    var card = (global.Subjects && global.Subjects.card && global.Subjects.card(sid, kid)) || {};
    return card.nameCn || card.title || kid;
  }

  /* ---------------- 证据汇总：一次 Mastery.evidence() 全扫描覆盖五科 ---------------- */
  function summaryMap() {
    if (!global.Mastery || !global.Mastery.evidence || !global.Mastery.summarize) return {};
    var rows = global.Mastery.evidence();
    var groups = {};
    rows.forEach(function (r) {
      if (!r || !r.subject || !r.kid) return;
      var byKid = groups[r.subject] || (groups[r.subject] = {});
      (byKid[r.kid] || (byKid[r.kid] = [])).push(r);
    });
    var out = {};
    Object.keys(groups).forEach(function (sid) {
      out[sid] = {};
      Object.keys(groups[sid]).forEach(function (kid) {
        out[sid][kid] = global.Mastery.summarize(groups[sid][kid]);
      });
    });
    return out;
  }

  function reached(s) {
    return !!s && s.samples >= 2 && s.accuracy >= 50;
  }

  /* ---------------- 四态派生 ---------------- */
  function stateOf(sid, kid, summary, celebrated) {
    if (!isActive(sid, kid)) return 'dormant';
    if (celebrated && celebrated[kid]) return 'lit'; /* 棘轮：台账优先于实时正确率 */
    if (reached(summary)) return 'lit';                /* 达标但 watcher 尚未落台账 */
    if (summary && summary.samples > 0) return 'glimmer';
    return 'dark';
  }

  function needOf(s) {
    if (!s || !s.samples) return '首次独立作答 2 题即可点亮';
    if (s.samples < 2) return '还差 ' + (2 - s.samples) + ' 题首次独立作答';
    if (s.accuracy < 50) return '正确率 ' + s.accuracy + '%，需达到 50%';
    return '';
  }

  function starInfo(sid, kid, summary, celebrated) {
    var c = celebrated || sm().celebrated;
    var s = arguments.length >= 3
      ? (summary || null)
      : (global.Mastery && global.Mastery.byKnowledge ? global.Mastery.byKnowledge(sid, kid) : null);
    var st = stateOf(sid, kid, s, c);
    return {
      kid: kid,
      subject: sid,
      title: titleOf(sid, kid),
      state: st,
      active: st !== 'dormant',
      samples: s ? s.samples : 0,
      correct: s ? s.correct : 0,
      accuracy: s ? s.accuracy : null,
      need: (st === 'dark' || st === 'glimmer') ? needOf(s) : '',
      celebratedAt: c[kid] ? c[kid].at : null
    };
  }

  function state(sid, kid) {
    var c = (global.Store && global.Store.get) ? sm().celebrated : {};
    var s = (global.Mastery && global.Mastery.byKnowledge) ? global.Mastery.byKnowledge(sid, kid) : null;
    return stateOf(sid, kid, s, c);
  }

  function detail(sid, kid) {
    var info = starInfo(sid, kid);
    var lay = layout(sid);
    var pos = (lay && lay.stars && lay.stars[kid]) || {};
    info.chapterId = pos.chapterId || null;
    info.chapterTitle = pos.chapterTitle || '';
    info.sectionTitle = pos.sectionTitle || '';
    info.learningState = (global.Mastery && global.Mastery.learningState) ? global.Mastery.learningState(sid, kid) : '未学';
    return info;
  }

  /* ==========================================================================
     知识图谱收集 + 跨学科星桥索引（空安全 + 100% 确定性）
     ========================================================================== */
  var layoutCache = {};
  var graphCache = {};

  function pushUnique(arr, val) {
    if (arr.indexOf(val) < 0) arr.push(val);
  }

  function buildSubjectGraph(sid) {
    var chapters = (global.Subjects && global.Subjects.chapters && global.Subjects.chapters(sid)) || [];
    var uLessons = (global.UNIFIED_LESSONS && global.UNIFIED_LESSONS.lessons) || {};
    var nodes = {};
    var allKids = [];
    var seq = 0;
    var i, j, k;

    for (i = 0; i < chapters.length; i += 1) {
      var ch = chapters[i];
      if (!ch) continue;
      var secs = ch.sections || [];
      for (j = 0; j < secs.length; j += 1) {
        var sec = secs[j];
        if (!sec) continue;
        var ids = sec.lessonIds || [];
        for (k = 0; k < ids.length; k += 1) {
          var kid = ids[k];
          if (!kid || nodes[kid]) continue;
          var card = (global.Subjects && global.Subjects.card && global.Subjects.card(sid, kid)) || {};
          var ul = uLessons[kid] && typeof uLessons[kid] === 'object' ? uLessons[kid] : null;
          var topicStr = card.topic || (global.Subjects && global.Subjects.topic ? global.Subjects.topic(card) : '') || sec.title || '';
          var lvl = typeof card.level === 'number' && isFinite(card.level) ? card.level : 2;
          nodes[kid] = {
            kid: kid,
            subject: sid,
            title: titleOf(sid, kid),
            chapterId: ch.id,
            chapterTitle: ch.title || '',
            sectionTitle: sec.title || '',
            secIdx: j,
            seqIdx: seq,
            level: lvl,
            topic: topicStr,
            rawPrereq: Array.isArray(card.prereq) ? card.prereq.slice() : [],
            ulPrereq: (ul && Array.isArray(ul.prerequisites)) ? ul.prerequisites.slice() : [],
            rawRelated: Array.isArray(card.related) ? card.related.slice() : [],
            prereqs: [],
            unlocks: [],
            related: []
          };
          allKids.push(kid);
          seq += 1;
        }
      }
    }

    var prereqPairSet = {};
    for (i = 0; i < allKids.length; i += 1) {
      var u = allKids[i];
      var node = nodes[u];
      var mergedP = node.rawPrereq.concat(node.ulPrereq);
      for (j = 0; j < mergedP.length; j += 1) {
        var p = mergedP[j];
        if (!p || p === u || !nodes[p]) continue;
        pushUnique(node.prereqs, p);
        pushUnique(nodes[p].unlocks, u);
        prereqPairSet[pairKey(u, p)] = true;
      }
    }

    /* 横向关联对称合并，并排除已存在直接 prereq/unlocks 的配对以避免语义和连线重叠 */
    var relatedSeen = {};
    for (i = 0; i < allKids.length; i += 1) {
      var a = allKids[i];
      var rList = nodes[a].rawRelated;
      for (j = 0; j < rList.length; j += 1) {
        var b = rList[j];
        if (!b || b === a || !nodes[b]) continue;
        var pk = pairKey(a, b);
        if (prereqPairSet[pk] || relatedSeen[pk]) continue;
        relatedSeen[pk] = true;
        pushUnique(nodes[a].related, b);
        pushUnique(nodes[b].related, a);
      }
    }

    /* 排序保证 100% 确定性：同章优先，其次按课序 */
    function makeSortFn(centerKid) {
      var myCh = nodes[centerKid].chapterId;
      return function (x, y) {
        var cx = nodes[x].chapterId === myCh ? 0 : 1;
        var cy = nodes[y].chapterId === myCh ? 0 : 1;
        if (cx !== cy) return cx - cy;
        return nodes[x].seqIdx - nodes[y].seqIdx;
      };
    }

    for (i = 0; i < allKids.length; i += 1) {
      var nKid = allKids[i];
      var cmp = makeSortFn(nKid);
      nodes[nKid].prereqs.sort(cmp);
      nodes[nKid].unlocks.sort(cmp);
      nodes[nKid].related.sort(cmp);
    }

    /* 构建跨学科星桥静态索引（from -> to 与 to -> from 双向） */
    var crossBridges = {};
    var conns = Array.isArray(global.SUBJECT_CONNECTIONS) ? global.SUBJECT_CONNECTIONS : [];
    for (i = 0; i < conns.length; i += 1) {
      var cn = conns[i];
      if (!cn || !cn.from || !cn.to) continue;
      if (cn.from.subject === sid && cn.from.id && nodes[cn.from.id]) {
        (crossBridges[cn.from.id] || (crossBridges[cn.from.id] = [])).push({
          targetSubject: cn.to.subject,
          targetKid: cn.to.id,
          targetTitle: titleOf(cn.to.subject, cn.to.id),
          direction: 'outgoing',
          title: cn.title || '',
          reason: cn.reason || ''
        });
      }
      if (cn.to.subject === sid && cn.to.id && nodes[cn.to.id]) {
        (crossBridges[cn.to.id] || (crossBridges[cn.to.id] = [])).push({
          targetSubject: cn.from.subject,
          targetKid: cn.from.id,
          targetTitle: titleOf(cn.from.subject, cn.from.id),
          direction: 'incoming',
          title: cn.title || '',
          reason: cn.reason || ''
        });
      }
    }

    /* 收集跨章边（prereq 有向、related 无向去重）与同章无向 relatedEdges */
    var relatedEdges = [];
    var crossChapterEdges = [];
    var relEdgeSet = {};
    var crossRelSet = {};
    var crossPreSet = {};

    for (i = 0; i < allKids.length; i += 1) {
      var cur = allKids[i];
      var curN = nodes[cur];
      for (j = 0; j < curN.prereqs.length; j += 1) {
        var pre = curN.prereqs[j];
        var preN = nodes[pre];
        if (preN.chapterId !== curN.chapterId) {
          var cpKey = pre + '->' + cur;
          if (!crossPreSet[cpKey]) {
            crossPreSet[cpKey] = true;
            crossChapterEdges.push({ a: pre, b: cur, from: pre, to: cur, kind: 'prereq' });
          }
        }
      }
      for (j = 0; j < curN.related.length; j += 1) {
        var rel = curN.related[j];
        var relN = nodes[rel];
        var uk = pairKey(cur, rel);
        var minK = cur < rel ? cur : rel;
        var maxK = cur < rel ? rel : cur;
        if (relN.chapterId === curN.chapterId) {
          if (!relEdgeSet[uk]) {
            relEdgeSet[uk] = true;
            relatedEdges.push({ a: minK, b: maxK, chapterId: curN.chapterId });
          }
        } else {
          if (!crossRelSet[uk]) {
            crossRelSet[uk] = true;
            crossChapterEdges.push({ a: minK, b: maxK, kind: 'related' });
          }
        }
      }
    }

    var graph = {
      sid: sid,
      chapters: chapters,
      nodes: nodes,
      allKids: allKids,
      relatedEdges: relatedEdges,
      crossChapterEdges: crossChapterEdges,
      crossBridges: crossBridges
    };
    graphCache[sid] = graph;
    return graph;
  }

  function ensureGraph(sid, force) {
    if (graphCache[sid] && !force) return graphCache[sid];
    return buildSubjectGraph(sid);
  }

  /* ==========================================================================
     章内「中心辐射 + 分支星链 / 螺旋星臂」确定性布局算法
     ========================================================================== */
  var MIN_STAR_DIST = 16.0;    /* 排斥目标间距（保证最终 >= 14.8 > 14 > 12） */
  var HARD_MIN_DIST = 14.6;    /* 兜底二次推斥下限 */
  var CLUSTER_MARGIN = 26;     /* 最外星到簇包围圆边界留白 */
  var CLUSTER_PAD = 42;        /* 簇间横向留白 */
  var ROW_GAP = 68;            /* 簇行纵向留白（留足下方星座标题胶囊与外环间距） */

  /* 1. 构造章内无环 DAG 并为每节点选择唯一主父 parentOf[u] */
  function buildChapterTree(chKids, graph) {
    var nodes = graph.nodes;
    var inSet = {};
    var i, j;
    for (i = 0; i < chKids.length; i += 1) inSet[chKids[i]] = true;

    var prereqs = {};
    var outAdj = {};
    for (i = 0; i < chKids.length; i += 1) {
      var k = chKids[i];
      prereqs[k] = [];
      outAdj[k] = [];
    }
    for (i = 0; i < chKids.length; i += 1) {
      var u = chKids[i];
      var list = nodes[u].prereqs;
      for (j = 0; j < list.length; j += 1) {
        var p = list[j];
        if (inSet[p] && p !== u && prereqs[u].indexOf(p) < 0) {
          prereqs[u].push(p);
          outAdj[p].push(u);
        }
      }
    }

    /* 若存在有向环，按 (level 升序, seqIdx 升序) 确定性打破最弱回边 */
    var topoOrder = [];
    var removed = {};
    while (topoOrder.length < chKids.length) {
      var indeg = {};
      var queue = [];
      var placed = {};
      topoOrder = [];
      for (i = 0; i < chKids.length; i += 1) {
        var id = chKids[i];
        var cnt = 0;
        for (j = 0; j < prereqs[id].length; j += 1) {
          if (!removed[prereqs[id][j] + '->' + id]) cnt += 1;
        }
        indeg[id] = cnt;
        if (cnt === 0) queue.push(id);
      }
      var head = 0;
      while (head < queue.length) {
        var cur = queue[head++];
        placed[cur] = true;
        topoOrder.push(cur);
        for (j = 0; j < outAdj[cur].length; j += 1) {
          var nxt = outAdj[cur][j];
          if (removed[cur + '->' + nxt]) continue;
          indeg[nxt] -= 1;
          if (indeg[nxt] === 0) queue.push(nxt);
        }
      }
      if (topoOrder.length < chKids.length) {
        var candidates = chKids.filter(function (id) { return !placed[id]; });
        candidates.sort(function (a, b) {
          if (nodes[a].level !== nodes[b].level) return nodes[a].level - nodes[b].level;
          return nodes[a].seqIdx - nodes[b].seqIdx;
        });
        var breakNode = candidates[0];
        var activeParents = prereqs[breakNode].filter(function (p) {
          return !placed[p] && !removed[p + '->' + breakNode];
        });
        if (!activeParents.length) break;
        activeParents.sort(function (a, b) {
          var sa = nodes[a].secIdx === nodes[breakNode].secIdx ? 1 : 0;
          var sb = nodes[b].secIdx === nodes[breakNode].secIdx ? 1 : 0;
          if (sa !== sb) return sa - sb; /* 优先删跨节边 */
          if (nodes[a].level !== nodes[b].level) return nodes[b].level - nodes[a].level;
          return nodes[b].seqIdx - nodes[a].seqIdx;
        });
        removed[activeParents[0] + '->' + breakNode] = true;
      }
    }

    var dagPrereqs = {};
    var dagDepth = {};
    for (i = 0; i < chKids.length; i += 1) {
      var k2 = chKids[i];
      dagPrereqs[k2] = prereqs[k2].filter(function (p) { return !removed[p + '->' + k2]; });
      dagDepth[k2] = 0;
    }
    for (i = 0; i < topoOrder.length; i += 1) {
      var tu = topoOrder[i];
      var md = 0;
      for (j = 0; j < dagPrereqs[tu].length; j += 1) {
        var tp = dagPrereqs[tu][j];
        if (dagDepth[tp] + 1 > md) md = dagDepth[tp] + 1;
      }
      dagDepth[tu] = md;
    }

    /* 为每节点至多选择 1 个主父节点 parentOf[u] */
    var parentOf = {};
    var childrenOf = {};
    for (i = 0; i < chKids.length; i += 1) childrenOf[chKids[i]] = [];

    for (i = 0; i < chKids.length; i += 1) {
      var kid = chKids[i];
      var ps = dagPrereqs[kid];
      if (!ps.length) {
        parentOf[kid] = null;
        continue;
      }
      var bestP = ps[0];
      var bestScore = -1e9;
      for (j = 0; j < ps.length; j += 1) {
        var candP = ps[j];
        var sameSec = nodes[candP].secIdx === nodes[kid].secIdx ? 1000 : 0;
        var depthBonus = dagDepth[candP] * 20;
        var lvlDiff = -Math.abs(nodes[kid].level - nodes[candP].level) * 5 - (nodes[candP].level > nodes[kid].level ? 30 : 0);
        var score = sameSec + depthBonus + lvlDiff - nodes[candP].seqIdx * 0.0001;
        if (score > bestScore) {
          bestScore = score;
          bestP = candP;
        }
      }
      parentOf[kid] = bestP;
      childrenOf[bestP].push(kid);
    }

    for (i = 0; i < chKids.length; i += 1) {
      var pid = chKids[i];
      childrenOf[pid].sort(function (a, b) {
        if (nodes[a].secIdx !== nodes[b].secIdx) return nodes[a].secIdx - nodes[b].secIdx;
        if (nodes[a].level !== nodes[b].level) return nodes[a].level - nodes[b].level;
        return nodes[a].seqIdx - nodes[b].seqIdx;
      });
    }

    /* 计算主树深度 depth、子树大小 subtreeSize 与 hub 枢纽标记 */
    var depth = {};
    var subtreeSize = {};
    function calcDepthSize(u, d) {
      depth[u] = d;
      var sz = 1;
      var ch = childrenOf[u];
      for (var cIdx = 0; cIdx < ch.length; cIdx += 1) {
        sz += calcDepthSize(ch[cIdx], d + 1);
      }
      subtreeSize[u] = sz;
      return sz;
    }
    for (i = 0; i < chKids.length; i += 1) {
      if (parentOf[chKids[i]] === null) calcDepthSize(chKids[i], 0);
    }

    var hub = {};
    for (i = 0; i < chKids.length; i += 1) {
      var hk = chKids[i];
      var inChRelCnt = 0;
      for (j = 0; j < nodes[hk].related.length; j += 1) {
        if (inSet[nodes[hk].related[j]]) inChRelCnt += 1;
      }
      var deg = prereqs[hk].length + outAdj[hk].length + inChRelCnt;
      hub[hk] = (childrenOf[hk].length >= 3) || (deg >= 4 && (childrenOf[hk].length >= 1 || prereqs[hk].length >= 1)) || (parentOf[hk] === null && subtreeSize[hk] >= 5);
    }

    return {
      prereqs: prereqs,
      outAdj: outAdj,
      parentOf: parentOf,
      childrenOf: childrenOf,
      depth: depth,
      subtreeSize: subtreeSize,
      hub: hub
    };
  }

  /* 2. 识别需要采用螺旋星臂排布的超大/扁平节（>16 星且高扇出或扁平无深链） */
  function detectSpiralSections(ch, tree, graph) {
    var spiralSecs = {};
    var secs = ch.sections || [];
    for (var sIdx = 0; sIdx < secs.length; sIdx += 1) {
      var ids = (secs[sIdx] && secs[sIdx].lessonIds) || [];
      if (ids.length <= 16) continue;
      var shallowCount = 0;
      var maxLocalFan = 0;
      var secSet = {};
      var i;
      for (i = 0; i < ids.length; i += 1) secSet[ids[i]] = true;
      for (i = 0; i < ids.length; i += 1) {
        var kid = ids[i];
        if ((tree.depth[kid] || 0) <= 1) shallowCount += 1;
        var localChildren = tree.childrenOf[kid].filter(function (c) { return !!secSet[c]; });
        if (localChildren.length > maxLocalFan) maxLocalFan = localChildren.length;
      }
      if (maxLocalFan >= 10 || shallowCount / ids.length >= 0.72) {
        var ordered = ids.slice().sort(function (a, b) {
          var ha = (tree.hub[a] ? 2 : 0) + (tree.childrenOf[a].length > 0 ? 1 : 0);
          var hb = (tree.hub[b] ? 2 : 0) + (tree.childrenOf[b].length > 0 ? 1 : 0);
          if (ha !== hb) return hb - ha;
          var pa = tree.parentOf[a] ? 1 : 0;
          var pb = tree.parentOf[b] ? 1 : 0;
          if (pa !== pb) return pa - pb;
          return graph.nodes[a].seqIdx - graph.nodes[b].seqIdx;
        });
        spiralSecs[sIdx] = ordered;
      }
    }
    return spiralSecs;
  }

  /* 3. 生成章内顶层布局单元（主干树、节链或螺旋星臂节块）并计算坐标 */
  function placeChapterStars(ch, chKids, tree, graph) {
    var nodes = graph.nodes;
    var spiralSecs = detectSpiralSections(ch, tree, graph);
    var inSpiral = {};
    var sIdxStr;
    for (sIdxStr in spiralSecs) {
      if (Object.prototype.hasOwnProperty.call(spiralSecs, sIdxStr)) {
        var arr = spiralSecs[sIdxStr];
        for (var si = 0; si < arr.length; si += 1) inSpiral[arr[si]] = true;
      }
    }

    var coords = {};
    var chainEdges = [];
    var units = [];
    var i, j;

    /* 先将非螺旋星臂的节点按照“有树结构的根”与“各节内孤立节点”分组 */
    var isolatedBySec = {};
    var treeRoots = [];
    for (i = 0; i < chKids.length; i += 1) {
      var k = chKids[i];
      if (inSpiral[k]) continue;
      if (tree.parentOf[k] === null) {
        if (tree.childrenOf[k].length === 0) {
          var secI = nodes[k].secIdx;
          (isolatedBySec[secI] || (isolatedBySec[secI] = [])).push(k);
        } else {
          treeRoots.push(k);
        }
      }
    }

    for (i = 0; i < treeRoots.length; i += 1) {
      var rk = treeRoots[i];
      /* 过滤掉已被接管到螺旋节中的后代，计算有效子树大小 */
      units.push({
        kind: 'tree',
        root: rk,
        secIdx: nodes[rk].secIdx,
        seqIdx: nodes[rk].seqIdx,
        weight: Math.pow(Math.max(1, tree.subtreeSize[rk]), 0.78)
      });
    }

    for (sIdxStr in spiralSecs) {
      if (!Object.prototype.hasOwnProperty.call(spiralSecs, sIdxStr)) continue;
      var sKids = spiralSecs[sIdxStr];
      units.push({
        kind: 'spiral',
        secIdx: Number(sIdxStr),
        seqIdx: nodes[sKids[0]].seqIdx,
        kids: sKids,
        weight: Math.pow(sKids.length, 0.72)
      });
    }

    Object.keys(isolatedBySec).forEach(function (secKey) {
      var list = isolatedBySec[secKey];
      list.sort(function (a, b) { return nodes[a].seqIdx - nodes[b].seqIdx; });
      units.push({
        kind: 'secChain',
        secIdx: Number(secKey),
        seqIdx: nodes[list[0]].seqIdx,
        kids: list,
        weight: Math.max(0.9, Math.pow(list.length, 0.72))
      });
    });

    units.sort(function (a, b) {
      if (a.secIdx !== b.secIdx) return a.secIdx - b.secIdx;
      return a.seqIdx - b.seqIdx;
    });

    /* 如果整章仅有孤立 secChain（如物理 SYN / 数学 MODEL），让多个孤立单节点节之间也建立轻量顺序脉络 */
    var hasAnyPrereq = false;
    for (i = 0; i < chKids.length; i += 1) {
      if (tree.prereqs[chKids[i]].length > 0) { hasAnyPrereq = true; break; }
    }
    if (!hasAnyPrereq && units.length > 1) {
      var leadKids = [];
      for (i = 0; i < units.length; i += 1) {
        if (units[i].kids && units[i].kids.length) leadKids.push(units[i].kids[0]);
      }
      for (i = 1; i < leadKids.length; i += 1) {
        chainEdges.push({
          a: leadKids[i - 1],
          b: leadKids[i],
          from: leadKids[i - 1],
          to: leadKids[i],
          kind: 'chain',
          primary: false,
          chapterId: ch.id,
          sectionTitle: nodes[leadKids[i]].sectionTitle
        });
      }
    }

    /* 权重 -> 角度扇区切分（保证小节也至少获得足够展角） */
    var totalW = 0;
    for (i = 0; i < units.length; i += 1) totalW += units[i].weight;
    if (totalW <= 0) totalW = 1;
    var baseRot = (hash32(ch.id) % 360) * Math.PI / 180;
    var minShare = Math.min(0.32, (Math.PI * 2) / Math.max(units.length * 1.6, 1));
    var rawAngles = [];
    var adjTotal = 0;
    for (i = 0; i < units.length; i += 1) {
      var angSpan = Math.max(minShare, (Math.PI * 2) * (units[i].weight / totalW));
      rawAngles.push(angSpan);
      adjTotal += angSpan;
    }

    /* 计算核心半径：单个大树根置中 (0,0)，多根均布核心圈 */
    var coreR = 0;
    if (units.length === 1) {
      coreR = 0;
    } else if (units.length <= 4) {
      coreR = 24;
    } else {
      coreR = Math.min(54, 18 + units.length * 3.8);
    }

    /* 子树叶权重统计（过滤螺旋节中的星） */
    var leafW = {};
    function calcLeafW(u) {
      if (leafW[u] != null) return leafW[u];
      var chs = tree.childrenOf[u].filter(function (c) { return !inSpiral[c]; });
      if (!chs.length) return (leafW[u] = 1);
      var sum = 0;
      for (var cI = 0; cI < chs.length; cI += 1) sum += calcLeafW(chs[cI]);
      return (leafW[u] = Math.max(1, sum));
    }

    /* 递归放置树状节点：中心辐射 + 长链弧线旋展 + 高扇出自动双排弧 */
    function placeTreeNode(u, ang0, ang1, rad, d, swirlDir) {
      var rng = mulberry32(hash32(u));
      var span = ang1 - ang0;
      var midAng = (ang0 + ang1) / 2;
      var swirl = d <= 1 ? 0 : swirlDir * Math.min(2.35, (d - 1) * 0.17);
      var jitterAng = span > 0 ? (rng() - 0.5) * Math.min(span * 0.16, 0.14) : 0;
      var jitterRad = rad > 0 ? (rng() - 0.5) * 4.0 : 0;
      var finalAng = midAng + swirl + jitterAng;
      var finalRad = Math.max(0, rad + jitterRad);

      coords[u] = {
        x: finalRad * Math.cos(finalAng),
        y: finalRad * Math.sin(finalAng)
      };

      var chs = tree.childrenOf[u].filter(function (c) { return !inSpiral[c]; });
      if (!chs.length) return;

      /* 将子节点区分为带深分支节点与纯叶节点；若纯叶过多(>7)则分两层微弧，防止扇爆 */
      var pureLeaves = [];
      var branchNodes = [];
      for (var cI = 0; cI < chs.length; cI += 1) {
        var cid = chs[cI];
        var subCh = tree.childrenOf[cid].filter(function (x) { return !inSpiral[x]; });
        if (subCh.length === 0) pureLeaves.push(cid);
        else branchNodes.push(cid);
      }

      var stepR = Math.max(13.5, 25.5 - d * 1.15);
      var childAngSpan = d === 0 && units.length === 1 ? Math.PI * 2 : Math.max(span, 0.45);
      var childStart = d === 0 && units.length === 1 ? finalAng : (midAng - childAngSpan / 2);

      if (pureLeaves.length > 7 && branchNodes.length === 0) {
        /* 局部星暴扇出：拆为 2 圈交错圆弧 */
        var innerCount = Math.ceil(pureLeaves.length * 0.44);
        var outerCount = pureLeaves.length - innerCount;
        for (var li = 0; li < pureLeaves.length; li += 1) {
          var leafId = pureLeaves[li];
          var isOuter = li >= innerCount;
          var layerIdx = isOuter ? (li - innerCount) : li;
          var layerLen = isOuter ? outerCount : innerCount;
          var frac = (layerIdx + 0.5) / Math.max(1, layerLen);
          var lAng = childStart + frac * childAngSpan + swirlDir * (d * 0.14 + (isOuter ? 0.08 : 0));
          var lRad = rad + stepR * (isOuter ? 1.85 : 1.0) + (mulberry32(hash32(leafId))() - 0.5) * 3.5;
          coords[leafId] = { x: lRad * Math.cos(lAng), y: lRad * Math.sin(lAng) };
        }
        return;
      }

      var childTotalW = 0;
      for (cI = 0; cI < chs.length; cI += 1) childTotalW += calcLeafW(chs[cI]);
      var curA = childStart;
      for (cI = 0; cI < chs.length; cI += 1) {
        var childId = chs[cI];
        var cSpan = childAngSpan * (calcLeafW(childId) / Math.max(1, childTotalW));
        var nextRad = rad + stepR;
        /* 多叶混杂时交替微错径向，给叶节点留呼吸空间 */
        if (chs.length >= 6 && tree.childrenOf[childId].length === 0 && (cI % 2 === 1)) {
          nextRad += 11;
        }
        placeTreeNode(childId, curA, curA + cSpan, nextRad, d + 1, swirlDir);
        curA += cSpan;
      }
    }

    /* 放置螺旋星臂大节（3–4 条优雅螺旋旋臂） */
    function placeSpiralUnit(unit, ang0, ang1, startR) {
      var kids = unit.kids;
      var M = kids.length;
      var arms = M >= 38 ? 4 : 3;
      var span = ang1 - ang0;
      var twistSign = (hash32(ch.id + ':' + unit.secIdx) % 2 === 0) ? 1 : -1;
      var armLists = [];
      var aI;
      for (aI = 0; aI < arms; aI += 1) armLists.push([]);
      for (var m = 0; m < M; m += 1) {
        armLists[m % arms].push(kids[m]);
      }

      for (aI = 0; aI < arms; aI += 1) {
        var list = armLists[aI];
        var baseAng = ang0 + ((aI + 0.5) / arms) * span;
        var prevK = null;
        for (var idx = 0; idx < list.length; idx += 1) {
          var kid = list[idx];
          var rng = mulberry32(hash32(kid));
          var r = Math.max(12, startR) + idx * 14.2 + (rng() - 0.5) * 2.5;
          var theta = baseAng + twistSign * (idx * 0.21 + Math.sqrt(idx) * 0.08) + (rng() - 0.5) * 0.05;
          coords[kid] = { x: r * Math.cos(theta), y: r * Math.sin(theta) };
          /* 同一螺旋臂上的非 prereq 兄弟节点补顺次 chain 脉络边 */
          if (prevK) {
            var hasDirect = (tree.prereqs[kid].indexOf(prevK) >= 0) || (tree.prereqs[prevK].indexOf(kid) >= 0);
            if (!hasDirect) {
              chainEdges.push({
                a: prevK,
                b: kid,
                from: prevK,
                to: kid,
                kind: 'chain',
                primary: true,
                chapterId: ch.id,
                sectionTitle: nodes[kid].sectionTitle
              });
            }
          }
          prevK = kid;
        }
      }
    }

    /* 放置同节孤立链节点 */
    function placeChainUnit(unit, ang0, ang1, startR) {
      var kids = unit.kids;
      var span = ang1 - ang0;
      var mid = (ang0 + ang1) / 2;
      var twistSign = (hash32(ch.id + ':c:' + unit.secIdx) % 2 === 0) ? 1 : -1;
      var prevK = null;
      for (var kIdx = 0; kIdx < kids.length; kIdx += 1) {
        var kid = kids[kIdx];
        var rng = mulberry32(hash32(kid));
        var r = (units.length === 1 && kIdx === 0) ? 0 : (startR + kIdx * 23 + (rng() - 0.5) * 3.5);
        var angSpread = span > 0.4 ? Math.sin(kIdx * 0.85) * Math.min(span * 0.24, 0.26) : 0;
        var theta = mid + twistSign * (kIdx * 0.13) + angSpread + (rng() - 0.5) * 0.06;
        coords[kid] = { x: r * Math.cos(theta), y: r * Math.sin(theta) };
        if (prevK) {
          chainEdges.push({
            a: prevK,
            b: kid,
            from: prevK,
            to: kid,
            kind: 'chain',
            primary: true,
            chapterId: ch.id,
            sectionTitle: nodes[kid].sectionTitle
          });
        }
        prevK = kid;
      }
    }

    /* 遍历放置全部顶级单元 */
    var curAng = baseRot;
    for (i = 0; i < units.length; i += 1) {
      var uItem = units[i];
      var uSpan = (Math.PI * 2) * (rawAngles[i] / adjTotal);
      var swirlDir = (hash32(ch.id + ':u:' + i) % 2 === 0) ? 1 : -1;
      if (uItem.kind === 'tree') {
        var rStart = units.length === 1 ? 0 : coreR;
        placeTreeNode(uItem.root, curAng, curAng + uSpan, rStart, 0, swirlDir);
      } else if (uItem.kind === 'spiral') {
        var spStart = units.length === 1 ? 14 : Math.max(coreR, 26);
        placeSpiralUnit(uItem, curAng, curAng + uSpan, spStart);
      } else {
        var chStart = units.length === 1 ? 0 : coreR;
        placeChainUnit(uItem, curAng, curAng + uSpan, chStart);
      }
      curAng += uSpan;
    }

    /* 4. 确定性力导向去重叠 + 兜底二次推斥（严格保证星间距 >= HARD_MIN_DIST 且 >= 14.6） */
    var pts = [];
    for (i = 0; i < chKids.length; i += 1) {
      var idK = chKids[i];
      var pos = coords[idK] || { x: 0, y: 0 };
      pts.push({
        kid: idK,
        x: pos.x,
        y: pos.y,
        tx: pos.x,
        ty: pos.y
      });
    }

    function runRepulsion(targetDist, maxIter, pullFactor) {
      var iter, aI, bI, pA, pB, dx, dy, dist, push, ux, uy, ang, moved;
      for (iter = 0; iter < maxIter; iter += 1) {
        moved = false;
        for (aI = 0; aI < pts.length; aI += 1) {
          pA = pts[aI];
          for (bI = aI + 1; bI < pts.length; bI += 1) {
            pB = pts[bI];
            dx = pB.x - pA.x;
            dy = pB.y - pA.y;
            dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < targetDist) {
              moved = true;
              if (dist < 0.001) {
                ang = (hash32(pairKey(pA.kid, pB.kid)) % 360) * Math.PI / 180;
                ux = Math.cos(ang);
                uy = Math.sin(ang);
              } else {
                ux = dx / dist;
                uy = dy / dist;
              }
              push = (targetDist - dist) * 0.54;
              pA.x -= ux * push;
              pA.y -= uy * push;
              pB.x += ux * push;
              pB.y += uy * push;
            }
          }
        }
        if (pullFactor > 0) {
          for (aI = 0; aI < pts.length; aI += 1) {
            pts[aI].x += (pts[aI].tx - pts[aI].x) * pullFactor;
            pts[aI].y += (pts[aI].ty - pts[aI].y) * pullFactor;
          }
        }
        if (!moved) break;
      }
    }

    function minPairDist() {
      var md = Infinity;
      for (var aI = 0; aI < pts.length; aI += 1) {
        for (var bI = aI + 1; bI < pts.length; bI += 1) {
          var dx = pts[bI].x - pts[aI].x;
          var dy = pts[bI].y - pts[aI].y;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d < md) md = d;
        }
      }
      return md;
    }

    runRepulsion(MIN_STAR_DIST, 70, 0.035);
    if (pts.length > 1 && minPairDist() < HARD_MIN_DIST) {
      runRepulsion(MIN_STAR_DIST, 140, 0);
    }
    var expandRound = 0;
    while (pts.length > 1 && minPairDist() < HARD_MIN_DIST && expandRound < 6) {
      for (i = 0; i < pts.length; i += 1) {
        pts[i].x *= 1.08;
        pts[i].y *= 1.08;
      }
      runRepulsion(MIN_STAR_DIST, 100, 0);
      expandRound += 1;
    }

    /* 5. 包围盒中心归零 & 严格计算簇半径 R（保证所有星都在 cl.r 之内） */
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (i = 0; i < pts.length; i += 1) {
      if (pts[i].x < minX) minX = pts[i].x;
      if (pts[i].x > maxX) maxX = pts[i].x;
      if (pts[i].y < minY) minY = pts[i].y;
      if (pts[i].y > maxY) maxY = pts[i].y;
    }
    var offX = pts.length ? (minX + maxX) / 2 : 0;
    var offY = pts.length ? (minY + maxY) / 2 : 0;
    var maxR = 0;
    var relPos = {};
    for (i = 0; i < pts.length; i += 1) {
      var rx = pts[i].x - offX;
      var ry = pts[i].y - offY;
      relPos[pts[i].kid] = { x: rx, y: ry };
      var rDist = Math.sqrt(rx * rx + ry * ry);
      if (rDist > maxR) maxR = rDist;
    }

    var R = Math.max(46, Math.ceil(maxR + CLUSTER_MARGIN));

    /* 收集该章全部主干边缘（prereq 边 + chain 边，严防自环或重复） */
    var chEdges = [];
    var edgeSeen = {};
    for (i = 0; i < chKids.length; i += 1) {
      var toKid = chKids[i];
      var psList = tree.prereqs[toKid];
      for (j = 0; j < psList.length; j += 1) {
        var fromKid = psList[j];
        if (fromKid === toKid) continue;
        var ek = fromKid + '->' + toKid;
        if (edgeSeen[ek]) continue;
        edgeSeen[ek] = true;
        chEdges.push({
          a: fromKid,
          b: toKid,
          from: fromKid,
          to: toKid,
          kind: 'prereq',
          primary: tree.parentOf[toKid] === fromKid,
          chapterId: ch.id,
          sectionTitle: nodes[toKid].sectionTitle
        });
      }
    }
    for (i = 0; i < chainEdges.length; i += 1) {
      var ce = chainEdges[i];
      if (ce.a === ce.b) continue;
      if (edgeSeen[ce.a + '->' + ce.b] || edgeSeen[ce.b + '->' + ce.a]) continue;
      edgeSeen[ce.a + '->' + ce.b] = true;
      chEdges.push(ce);
    }

    return {
      R: R,
      relPos: relPos,
      edges: chEdges
    };
  }

  /* 4. 按 section 或主枝计算子星云分瓣 cl.lobes（在最终坐标平移后调用） */
  function buildClusterLobes(ch, chKids, stars, tree, graph) {
    var secs = (ch.sections || []).filter(function (s) { return s && s.lessonIds && s.lessonIds.length; });
    var groups = [];
    var i;

    if (secs.length >= 2) {
      for (i = 0; i < secs.length; i += 1) {
        var sKids = secs[i].lessonIds.filter(function (kid) { return !!stars[kid]; });
        if (sKids.length) {
          groups.push({ title: secs[i].title || '', kids: sKids });
        }
      }
    } else if (chKids.length >= 10) {
      /* 单节大章按主枝划分 2–4 个子星云瓣 */
      var roots = chKids.filter(function (kid) { return tree.parentOf[kid] === null; });
      var buckets = [];
      if (roots.length >= 2) {
        for (i = 0; i < roots.length; i += 1) {
          buckets.push({ lead: roots[i], kids: [] });
        }
      } else if (roots.length === 1 && tree.childrenOf[roots[0]].length >= 2) {
        var topCh = tree.childrenOf[roots[0]];
        for (i = 0; i < topCh.length; i += 1) {
          buckets.push({ lead: topCh[i], kids: [] });
        }
      }
      if (buckets.length >= 2) {
        var assigned = {};
        function collectBranch(u, arr) {
          if (assigned[u]) return;
          assigned[u] = true;
          arr.push(u);
          var sub = tree.childrenOf[u];
          for (var sI = 0; sI < sub.length; sI += 1) collectBranch(sub[sI], arr);
        }
        for (i = 0; i < buckets.length; i += 1) {
          collectBranch(buckets[i].lead, buckets[i].kids);
        }
        if (roots.length === 1 && !assigned[roots[0]]) {
          buckets[0].kids.unshift(roots[0]);
          assigned[roots[0]] = true;
        }
        /* 若分支过多(>4)，合并最小的几支，保持 2–4 瓣清爽直观 */
        while (buckets.length > 4) {
          buckets.sort(function (a, b) { return b.kids.length - a.kids.length; });
          var small = buckets.pop();
          buckets[buckets.length - 1].kids = buckets[buckets.length - 1].kids.concat(small.kids);
        }
        for (i = 0; i < buckets.length; i += 1) {
          if (buckets[i].kids.length) {
            groups.push({
              title: graph.nodes[buckets[i].lead].title || (secs[0] && secs[0].title) || ch.title,
              kids: buckets[i].kids
            });
          }
        }
      }
    }

    if (!groups.length && chKids.length) {
      groups.push({
        title: (secs[0] && secs[0].title) || ch.title || '',
        kids: chKids.slice()
      });
    }

    var lobes = [];
    for (i = 0; i < groups.length; i += 1) {
      var g = groups[i];
      var sx = 0, sy = 0, cnt = 0, j;
      for (j = 0; j < g.kids.length; j += 1) {
        var sp = stars[g.kids[j]];
        if (!sp) continue;
        sx += sp.x;
        sy += sp.y;
        cnt += 1;
      }
      if (!cnt) continue;
      var lcx = sx / cnt;
      var lcy = sy / cnt;
      var maxD = 0;
      for (j = 0; j < g.kids.length; j += 1) {
        var sp2 = stars[g.kids[j]];
        if (!sp2) continue;
        var d = Math.sqrt((sp2.x - lcx) * (sp2.x - lcx) + (sp2.y - lcy) * (sp2.y - lcy));
        if (d > maxD) maxD = d;
      }
      lobes.push({
        title: g.title,
        cx: lcx,
        cy: lcy,
        r: Math.max(20, Math.ceil(maxD + 16)),
        kids: g.kids.slice()
      });
    }
    return lobes;
  }

  /* ==========================================================================
     布局入口：StarMap.layout(sid, force)
     ========================================================================== */
  function layout(sid, force) {
    if (layoutCache[sid] && !force) return layoutCache[sid];
    var graph = ensureGraph(sid, !!force);
    var chapters = graph.chapters;
    var nodes = graph.nodes;

    var chPlans = [];
    var totalArea = 0;
    var maxDiam = 0;
    var i, j, k;

    for (i = 0; i < chapters.length; i += 1) {
      var ch = chapters[i];
      var chKids = [];
      var secs = ch.sections || [];
      for (j = 0; j < secs.length; j += 1) {
        var ids = (secs[j] && secs[j].lessonIds) || [];
        for (k = 0; k < ids.length; k += 1) {
          if (ids[k]) chKids.push(ids[k]);
        }
      }
      if (!chKids.length) continue;
      var tree = buildChapterTree(chKids, graph);
      var plan = placeChapterStars(ch, chKids, tree, graph);
      chPlans.push({ ch: ch, kids: chKids, tree: tree, plan: plan });
      var diam = 2 * plan.R;
      totalArea += diam * diam;
      if (diam > maxDiam) maxDiam = diam;
    }

    var idealW = Math.round(Math.sqrt(Math.max(1, totalArea) * 2.35));
    var worldW = Math.max(1420, Math.min(2400, idealW), maxDiam + 40);
    var clusters = [];
    var stars = {};
    var edges = [];
    var x = 0, y = 0, rowH = 0, maxUsedW = 0;

    for (i = 0; i < chPlans.length; i += 1) {
      var item = chPlans[i];
      var cObj = item.ch;
      var R = item.plan.R;
      if (x > 0 && x + 2 * R > worldW) {
        x = 0;
        y += rowH + ROW_GAP;
        rowH = 0;
      }
      var cx = x + R;
      var cy = y + R;
      x += 2 * R + CLUSTER_PAD;
      if (x > maxUsedW) maxUsedW = x;
      rowH = Math.max(rowH, 2 * R);

      for (j = 0; j < item.kids.length; j += 1) {
        var kid = item.kids[j];
        var nd = nodes[kid];
        var rp = item.plan.relPos[kid] || { x: 0, y: 0 };
        stars[kid] = {
          kid: kid,
          subject: sid,
          chapterId: cObj.id,
          chapterTitle: cObj.title,
          sectionTitle: nd.sectionTitle,
          x: cx + rp.x,
          y: cy + rp.y,
          active: isActive(sid, kid),
          depth: item.tree.depth[kid] || 0,
          hub: !!item.tree.hub[kid],
          level: nd.level,
          parentKid: item.tree.parentOf[kid] || null,
          hasCrossBridge: !!(graph.crossBridges[kid] && graph.crossBridges[kid].length),
          ring: nd.secIdx,
          idx: nd.seqIdx
        };
      }

      for (j = 0; j < item.plan.edges.length; j += 1) {
        edges.push(item.plan.edges[j]);
      }

      var lobes = buildClusterLobes(cObj, item.kids, stars, item.tree, graph);
      clusters.push({
        id: cObj.id,
        title: cObj.title,
        cx: cx,
        cy: cy,
        r: R,
        kids: item.kids.slice(),
        activeKids: item.kids.filter(function (idK) { return isActive(sid, idK); }),
        lobes: lobes
      });
    }

    var out = {
      world: {
        w: Math.max(worldW, maxUsedW),
        h: Math.max(600, y + rowH + ROW_GAP)
      },
      clusters: clusters,
      stars: stars,
      edges: edges,
      relatedEdges: graph.relatedEdges.slice(),
      crossChapterEdges: graph.crossChapterEdges.slice(),
      crossBridges: graph.crossBridges
    };
    layoutCache[sid] = out;
    return out;
  }

  /* ==========================================================================
     实时图谱关系查询：StarMap.relations(sid, kid)
     ========================================================================== */
  function relations(sid, kid) {
    var empty = { prereqs: [], unlocks: [], related: [], crossSubject: [] };
    if (!sid || !kid) return empty;
    var graph = ensureGraph(sid);
    var node = graph.nodes[kid];
    if (!node) return empty;

    var lay = layout(sid);
    var myStar = (lay && lay.stars && lay.stars[kid]) || null;
    var allSummaries = (global.Mastery && global.Mastery.evidence) ? summaryMap() : null;
    var celebrated = (global.Store && global.Store.get) ? sm().celebrated : {};

    function resolveState(targetSid, targetKid) {
      if (allSummaries) {
        var sMap = allSummaries[targetSid] || {};
        return stateOf(targetSid, targetKid, sMap[targetKid] || null, celebrated);
      }
      return state(targetSid, targetKid);
    }

    function mapSameSubject(list, isPrereqList, isUnlocksList) {
      return list.map(function (relKid) {
        var relNode = graph.nodes[relKid] || {};
        var relStar = (lay && lay.stars && lay.stars[relKid]) || null;
        var st = resolveState(sid, relKid);
        var isPrimary = false;
        if (isPrereqList && myStar && myStar.parentKid === relKid) isPrimary = true;
        if (isUnlocksList && relStar && relStar.parentKid === kid) isPrimary = true;
        return {
          kid: relKid,
          title: relNode.title || titleOf(sid, relKid),
          state: st,
          active: st !== 'dormant',
          chapterId: relNode.chapterId || null,
          chapterTitle: relNode.chapterTitle || '',
          sectionTitle: relNode.sectionTitle || '',
          crossChapter: relNode.chapterId !== node.chapterId,
          primary: isPrimary
        };
      });
    }

    var rawCross = graph.crossBridges[kid] || [];
    var crossSubject = rawCross.map(function (br) {
      var st = resolveState(br.targetSubject, br.targetKid);
      return {
        targetSubject: br.targetSubject,
        targetKid: br.targetKid,
        targetTitle: br.targetTitle || titleOf(br.targetSubject, br.targetKid),
        direction: br.direction,
        title: br.title,
        reason: br.reason,
        state: st,
        active: st !== 'dormant'
      };
    });

    return {
      prereqs: mapSameSubject(node.prereqs, true, false),
      unlocks: mapSameSubject(node.unlocks, false, true),
      related: mapSameSubject(node.related, false, false),
      crossSubject: crossSubject
    };
  }

  /* ---------------- 学科视图与计数（分母只算活跃星） ---------------- */
  function subjectView(sid) {
    var lay = layout(sid);
    var summaries = summaryMap()[sid] || {};
    var celebrated = sm().celebrated;
    var totals = { active: 0, lit: 0, glimmer: 0, dark: 0, dormant: 0, chaptersComplete: 0, chaptersActive: 0 };
    var chapters = ((global.Subjects && global.Subjects.chapters && global.Subjects.chapters(sid)) || []).map(function (ch) {
      var all = [];
      var sections = (ch.sections || []).map(function (sec) {
        var arr = (sec.lessonIds || []).map(function (kid) {
          var info = starInfo(sid, kid, summaries[kid] || null, celebrated);
          all.push(info);
          totals[info.state] += 1;
          if (info.active) totals.active += 1;
          return info;
        });
        return { title: sec.title, stars: arr };
      });
      var active = all.filter(function (s) { return s.active; });
      var lit = active.filter(function (s) { return s.state === 'lit'; });
      var complete = active.length > 0 && lit.length === active.length;
      if (active.length) totals.chaptersActive += 1;
      if (complete) totals.chaptersComplete += 1;
      return {
        id: ch.id,
        title: ch.title,
        sections: sections,
        counts: { active: active.length, lit: lit.length, complete: complete }
      };
    });
    return { subject: sid, counts: totals, chapters: chapters, layout: lay };
  }

  /* 轻量计数：不触发布局计算 layout(sid)，也不重复扫描 Mastery.evidence() */
  function countsForSubject(sid, summaries, celebrated) {
    var totals = { active: 0, lit: 0, glimmer: 0, dark: 0, dormant: 0, chaptersComplete: 0, chaptersActive: 0 };
    var chapters = (global.Subjects && global.Subjects.chapters && global.Subjects.chapters(sid)) || [];
    for (var i = 0; i < chapters.length; i += 1) {
      var ch = chapters[i];
      if (!ch) continue;
      var chActive = 0;
      var chLit = 0;
      var secs = ch.sections || [];
      for (var j = 0; j < secs.length; j += 1) {
        var ids = (secs[j] && secs[j].lessonIds) || [];
        for (var k = 0; k < ids.length; k += 1) {
          var kid = ids[k];
          var st = stateOf(sid, kid, summaries[kid] || null, celebrated);
          totals[st] += 1;
          if (st !== 'dormant') {
            totals.active += 1;
            chActive += 1;
            if (st === 'lit') chLit += 1;
          }
        }
      }
      if (chActive > 0) {
        totals.chaptersActive += 1;
        if (chLit === chActive) totals.chaptersComplete += 1;
      }
    }
    return totals;
  }

  function counts(sid, allSummaries) {
    var summaries = (allSummaries || summaryMap())[sid] || {};
    var celebrated = sm().celebrated;
    return countsForSubject(sid, summaries, celebrated);
  }

  var _countsAllCache = { state: null, key: '', out: null };
  function countsAll(sids) {
    var S = global.Store && global.Store.get ? global.Store.get() : null;
    var list = Array.isArray(sids) && sids.length ? sids : activeSubjectIds();
    var celebrated = sm().celebrated;
    var rev = (global.Store && typeof global.Store.revision === 'function') ? global.Store.revision() : 0;
    var fp = S ? fingerprint(S) : '';
    var cKey = rev + '|' + fp + '|' + Object.keys(celebrated).length + '|' + list.join(',');
    if (_countsAllCache.state === S && _countsAllCache.key === cKey && _countsAllCache.out) {
      var cloned = {};
      for (var ci = 0; ci < list.length; ci += 1) {
        var csid = list[ci];
        cloned[csid] = Object.assign({}, _countsAllCache.out[csid]);
      }
      return cloned;
    }
    var allSummaries = summaryMap();
    var out = {};
    for (var i = 0; i < list.length; i += 1) {
      var sid = list[i];
      out[sid] = countsForSubject(sid, allSummaries[sid] || {}, celebrated);
    }
    _countsAllCache.state = S;
    _countsAllCache.key = cKey;
    _countsAllCache.out = out;
    var res = {};
    for (var ri = 0; ri < list.length; ri += 1) {
      var rsid = list[ri];
      res[rsid] = Object.assign({}, out[rsid]);
    }
    return res;
  }

  /* ---------------- 事件 ---------------- */
  var eventListeners = [];
  function emit(evt) {
    eventListeners.slice().forEach(function (fn) {
      try { fn(evt); } catch (e) { if (global.console) console.warn(e); }
    });
  }

  function onEvent(fn) {
    eventListeners.push(fn);
    return function () {
      eventListeners = eventListeners.filter(function (f) { return f !== fn; });
    };
  }

  /* ---------------- 廉价指纹（不含 starMap 自身，天然收敛） ---------------- */
  function fingerprint(S) {
    function len(a) { return (a && a.length) || 0; }
    function keys(o) { return o ? Object.keys(o).length : 0; }
    function edge(a) {
      var n = len(a);
      if (!n) return '';
      var head = a[0], tail = a[n - 1];
      return String((head && head.at) || '') + '/' + String((tail && tail.at) || '');
    }
    function correctCount(a) {
      var n = 0;
      if (!a) return 0;
      for (var i = 0; i < a.length; i++) if (a[i] && a[i].correct === true) n += 1;
      return n;
    }
    var pa = (S.physicsChecks && S.physicsChecks.attempts) || {};
    var submitted = 0;
    Object.keys(pa).forEach(function (k) { if (pa[k] && pa[k].submittedAt) submitted += 1; });
    var hist = 0, histCorrect = 0, active = 0;
    if (global.Remediation && typeof global.Remediation.list === 'function') {
      global.Remediation.list().forEach(function (r) {
        if (!r) return;
        var h = r.history || [];
        hist += h.length;
        for (var hi = 0; hi < h.length; hi++) if (h[hi] && h[hi].correct === true) histCorrect += 1;
        if (r.active) active += 1;
      });
    }
    var att = S.attempts || [], qa = S.question_attempts || [];
    var paperCount = (global.Papers && typeof global.Papers.attempts === 'function') ? global.Papers.attempts().length : 0;
    return [len(att), len(qa), correctCount(att), correctCount(qa), submitted, keys(S.topicTests && S.topicTests.attempts),
      hist, histCorrect, active, paperCount, edge(att), edge(qa)].join('|');
  }

  /* ---------------- watcher：指纹闸门 + 防重入 + 防抖 save ---------------- */
  var lastFp = null;
  var refreshing = false;
  function refresh() {
    if (refreshing) return { changed: false, newlyLit: [] };
    var S = global.Store.get();
    var fp = fingerprint(S);
    if (fp === lastFp) return { changed: false, newlyLit: [] };
    refreshing = true;
    var result = { changed: false, newlyLit: [] };
    try {
      var summaries = summaryMap();
      var c = sm();
      var now = new Date().toISOString();
      var newlyLit = [];
      var touched = {};
      Object.keys(summaries).forEach(function (sid) {
        Object.keys(summaries[sid]).forEach(function (kid) {
          var s = summaries[sid][kid];
          if (reached(s) && isActive(sid, kid) && !c.celebrated[kid]) {
            c.celebrated[kid] = { at: now, subject: sid, samples: s.samples, accuracy: s.accuracy };
            c.pending[kid] = { at: now, subject: sid };
            newlyLit.push(kid);
            touched[sid] = true;
          }
        });
      });
      if (newlyLit.length) {
        /* 防抖落盘：watcher 内禁 save(true)，避免同步重入 persist；
           台账写入不改变指纹，下一次 persist 触发时闸门直接 skip，恰好收敛。 */
        global.Store.save();
        newlyLit.forEach(function (kid) {
          var sid = c.celebrated[kid].subject;
          emit({ type: 'lit', kid: kid, subject: sid, title: titleOf(sid, kid) });
        });
        Object.keys(touched).forEach(function (sid) {
          var lay = layout(sid);
          lay.clusters.forEach(function (cl) {
            if (!cl.activeKids.length) return;
            var hadNew = cl.activeKids.some(function (kid) { return newlyLit.indexOf(kid) >= 0; });
            if (hadNew && cl.activeKids.every(function (kid) { return !!c.celebrated[kid]; })) {
              emit({ type: 'chapter', subject: sid, chapterId: cl.id, title: cl.title });
            }
          });
          var allActive = [];
          lay.clusters.forEach(function (cl) { allActive = allActive.concat(cl.activeKids); });
          if (allActive.length &&
              allActive.some(function (kid) { return newlyLit.indexOf(kid) >= 0; }) &&
              allActive.every(function (kid) { return !!c.celebrated[kid]; })) {
            var reg = global.Subjects.registry[sid] || {};
            emit({ type: 'subject', subject: sid, title: reg.name || sid });
          }
        });
        result.changed = true;
        result.newlyLit = newlyLit;
      }
      lastFp = fp;
    } finally { refreshing = false; }
    return result;
  }

  function onStoreChange() {
    refresh();
  }
  if (global.Store && global.Store.subscribe) global.Store.subscribe(onStoreChange);

  /* ---------------- 启动补录（新装 / 导入后台账为空时静默补全，庆祝走 pending 回放） ---------------- */
  function bootstrap() {
    var summaries = summaryMap();
    var c = sm();
    var now = new Date().toISOString();
    var added = 0;
    Object.keys(summaries).forEach(function (sid) {
      Object.keys(summaries[sid]).forEach(function (kid) {
        var s = summaries[sid][kid];
        if (reached(s) && isActive(sid, kid) && !c.celebrated[kid]) {
          c.celebrated[kid] = { at: now, subject: sid, samples: s.samples, accuracy: s.accuracy };
          c.pending[kid] = { at: now, subject: sid };
          added += 1;
        }
      });
    });
    if (added) global.Store.save();
    lastFp = fingerprint(global.Store.get());
    return { added: added, pending: Object.keys(c.pending).length };
  }

  /* ---------------- 待回放庆祝：取走清空，回放上限 12 颗，total 供汇总横幅 ---------------- */
  function consumePending(sid) {
    var c = sm();
    var kids = Object.keys(c.pending).filter(function (kid) { return !sid || c.pending[kid].subject === sid; });
    kids.sort(function (a, b) { return String(c.pending[a].at).localeCompare(String(c.pending[b].at)); });
    var total = kids.length;
    var items = kids.slice(0, 12).map(function (kid) {
      return { kid: kid, subject: c.pending[kid].subject, at: c.pending[kid].at, title: titleOf(c.pending[kid].subject, kid) };
    });
    if (total) {
      kids.forEach(function (kid) { delete c.pending[kid]; });
      global.Store.save();
    }
    return { items: items, total: total };
  }

  function pendingCount(sid) {
    var c = sm();
    return Object.keys(c.pending).filter(function (kid) { return !sid || c.pending[kid].subject === sid; }).length;
  }

  /* 星图页实时播放庆祝后调用：这些 kid 不再排队回放，避免重复庆祝 */
  function markSeen(kids) {
    var c = sm();
    var changed = false;
    (kids || []).forEach(function (kid) { if (c.pending[kid]) { delete c.pending[kid]; changed = true; } });
    if (changed) global.Store.save();
    return changed;
  }

  /* ---------------- 音效偏好 ---------------- */
  function prefs() {
    return sm().prefs;
  }

  function setSound(on) {
    var c = sm();
    c.prefs.sound = !!on;
    global.Store.save();
    return c.prefs.sound;
  }

  var StarMap = {
    isActive: isActive,
    titleOf: titleOf,
    state: state,
    starInfo: starInfo,
    detail: detail,
    subjectView: subjectView,
    counts: counts,
    countsAll: countsAll,
    layout: layout,
    relations: relations,
    summaryMap: summaryMap,
    bootstrap: bootstrap,
    refresh: refresh,
    consumePending: consumePending,
    pendingCount: pendingCount,
    markSeen: markSeen,
    onEvent: onEvent,
    prefs: prefs,
    setSound: setSound,
    fingerprint: fingerprint
  };
  if (Object.defineProperty) {
    Object.defineProperty(StarMap, 'SUBJECTS', {
      enumerable: true,
      configurable: true,
      get: activeSubjectIds
    });
  } else {
    StarMap.SUBJECTS = activeSubjectIds();
  }

  global.StarMap = StarMap;
  if (typeof module !== 'undefined' && module.exports) { module.exports = StarMap; }
})(typeof window !== 'undefined' ? window : this);
