/* ==========================================================================
   transition-scenes.js — 三幕微立体静物过渡画布 · 轻微 3D 景深视差 · 极简三段式结课舞台
   严格 ES5 IIFE（仅使用 var / function），零外部依赖。
   ========================================================================== */
(function (global) {
  'use strict';

  var h = UI.h;
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var TRANSITION_ART_VER = '20261130-art-1';
  var RING_GOAL_SECONDS = 45 * 60;

  var parallaxSlots = Object.create(null);

  function doc() { return global.document; }

  function isInteractiveBrowser() {
    var d = doc();
    if (!d || typeof d.createElement !== 'function') return false;
    var loc = global.location;
    if (!loc || !loc.protocol) return false;
    return loc.protocol === 'http:' || loc.protocol === 'https:' || loc.protocol === 'file:';
  }

  function prefersReducedMotion() {
    try {
      return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) { return false; }
  }

  function supportsFineHover() {
    try {
      if (!global.matchMedia) return true;
      return !global.matchMedia('(hover: none)').matches;
    } catch (e) { return true; }
  }

  function clearSlot(slotName) {
    var fn = parallaxSlots[slotName];
    parallaxSlots[slotName] = null;
    if (typeof fn === 'function') {
      try { fn(); } catch (e) {}
    }
  }

  function clearAll() {
    Object.keys(parallaxSlots).forEach(function (k) { clearSlot(k); });
  }

  function attachParallax(listenEl, sceneEl) {
    if (!listenEl || !sceneEl || !isInteractiveBrowser()) return null;
    if (prefersReducedMotion() || !supportsFineHover()) return null;
    if (typeof listenEl.addEventListener !== 'function') return null;

    var targetX = 0, targetY = 0;
    var curX = 0, curY = 0;
    var rafId = 0;
    var alive = true;
    var raf = global.requestAnimationFrame;
    var caf = global.cancelAnimationFrame;

    function applyVars(x, y) {
      if (!sceneEl || !sceneEl.style || typeof sceneEl.style.setProperty !== 'function') return;
      sceneEl.style.setProperty('--ft-px', x.toFixed(4));
      sceneEl.style.setProperty('--ft-py', y.toFixed(4));
    }

    function step() {
      rafId = 0;
      if (!alive || !sceneEl.isConnected) return;
      curX += (targetX - curX) * 0.14;
      curY += (targetY - curY) * 0.14;
      if (Math.abs(targetX - curX) < 0.004 && Math.abs(targetY - curY) < 0.004) {
        curX = targetX;
        curY = targetY;
        applyVars(curX, curY);
        return;
      }
      applyVars(curX, curY);
      if (typeof raf === 'function') rafId = raf(step);
    }

    function schedule() {
      if (rafId || !alive) return;
      if (typeof raf === 'function') rafId = raf(step);
      else { curX = targetX; curY = targetY; applyVars(curX, curY); }
    }

    function onMove(e) {
      if (!e || !alive) return;
      if (e.pointerType && e.pointerType !== 'mouse') return;
      var rect = typeof listenEl.getBoundingClientRect === 'function' ? listenEl.getBoundingClientRect() : null;
      if (!rect || !rect.width || !rect.height) return;
      var nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      var ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      if (nx < -1) nx = -1; else if (nx > 1) nx = 1;
      if (ny < -1) ny = -1; else if (ny > 1) ny = 1;
      targetX = nx;
      targetY = ny;
      schedule();
    }

    function onLeave() {
      targetX = 0;
      targetY = 0;
      schedule();
    }

    listenEl.addEventListener('pointermove', onMove, { passive: true });
    listenEl.addEventListener('pointerleave', onLeave, { passive: true });

    return function unbind() {
      alive = false;
      if (rafId && typeof caf === 'function') {
        try { caf(rafId); } catch (e) {}
      }
      rafId = 0;
      try {
        listenEl.removeEventListener('pointermove', onMove);
        listenEl.removeEventListener('pointerleave', onLeave);
      } catch (e) {}
      applyVars(0, 0);
    };
  }

  function bindSlot(slotName, listenEl, sceneEl) {
    clearSlot(slotName);
    parallaxSlots[slotName] = attachParallax(listenEl, sceneEl);
  }

  function svgEl(tag, attrs, children) {
    var d = doc();
    if (!d || typeof d.createElementNS !== 'function') return h('div');
    var node = d.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] != null) node.setAttribute(k, String(attrs[k]));
      });
    }
    if (Array.isArray(children)) {
      children.forEach(function (c) { if (c) node.appendChild(c); });
    }
    return node;
  }

  function buildArtPair(kind) {
    var base = 'assets/transitions/' + kind;
    var q = '?v=' + TRANSITION_ART_VER;
    return [
      h('img.ft-art.ft-art-day', {
        src: base + '-day.webp' + q,
        alt: '',
        'aria-hidden': 'true',
        decoding: 'async',
        draggable: 'false'
      }),
      h('img.ft-art.ft-art-night', {
        src: base + '-night.webp' + q,
        alt: '',
        'aria-hidden': 'true',
        decoding: 'async',
        draggable: 'false'
      })
    ];
  }

  /* 第一幕（welcome）与第三幕（complete）：微立体静物插画 + 柔和暖光晕 + 浮游微尘 */
  function buildScene(kind, opts) {
    opts = opts || {};
    var isWelcome = kind === 'welcome';
    var isCelebrate = !!opts.celebrate;
    var needsReview = !!opts.needsReview;
    var sceneCls = 'div.ft-scene.ft-scene-' + kind
      + (isCelebrate ? '.is-celebrate' : '')
      + (needsReview ? '.is-needs-review' : '');

    var glowExtras = [h('div.ft-glow-core', { 'aria-hidden': 'true' })];
    if (isWelcome) {
      glowExtras.push(svgEl('svg', {
        'class': 'ft-orbit-svg',
        viewBox: '0 0 380 260',
        'aria-hidden': 'true'
      }, [
        svgEl('defs', null, [
          svgEl('linearGradient', { id: 'ftWelcomeArc', x1: '0%', y1: '50%', x2: '100%', y2: '50%' }, [
            svgEl('stop', { offset: '0%', 'stop-color': 'var(--accent)', 'stop-opacity': '0.03' }),
            svgEl('stop', { offset: '50%', 'stop-color': 'var(--accent)', 'stop-opacity': '0.32' }),
            svgEl('stop', { offset: '100%', 'stop-color': '#e2a94c', 'stop-opacity': '0.12' })
          ])
        ]),
        svgEl('path', {
          d: 'M 32 214 A 178 178 0 0 1 348 214',
          fill: 'none', stroke: 'url(#ftWelcomeArc)', 'stroke-width': '1.15', 'stroke-dasharray': '3 7'
        })
      ]));
    } else if (isCelebrate) {
      glowExtras.push(svgEl('svg', {
        'class': 'ft-orbit-svg',
        viewBox: '0 0 360 240',
        'aria-hidden': 'true'
      }, [
        svgEl('circle', {
          cx: 180, cy: 122, r: 96,
          fill: 'none', stroke: '#e8b65a', 'stroke-width': '1.1', 'stroke-dasharray': '3 8', opacity: '0.46',
          'class': 'focus-svg-breath-slow'
        })
      ]));
    }

    var dustNodes = isWelcome
      ? [
          svgEl('circle', { cx: 138, cy: 108, r: 2.1, fill: '#f6cb72', 'class': 'focus-svg-float-1' }),
          svgEl('circle', { cx: 244, cy: 118, r: 1.8, fill: '#f6cb72', 'class': 'focus-svg-float-2' }),
          svgEl('circle', { cx: 204, cy: 92, r: 1.5, fill: 'var(--accent)', 'class': 'focus-svg-float-3' }),
          svgEl('path', {
            d: 'M 304 82 L 305.8 86.2 L 310 88 L 305.8 89.8 L 304 94 L 302.2 89.8 L 298 88 L 302.2 86.2 Z',
            fill: '#e8b65a', opacity: '0.78', 'class': 'focus-svg-spark'
          }),
          svgEl('circle', { cx: 78, cy: 96, r: 2.0, fill: '#e8b65a', opacity: '0.62', 'class': 'focus-svg-spark' })
        ]
      : [
          svgEl('circle', { cx: 106, cy: 84, r: 2.0, fill: '#f6cb72', 'class': 'focus-svg-float-1' }),
          svgEl('circle', { cx: 258, cy: 76, r: 1.8, fill: isCelebrate ? '#f6cb72' : 'var(--accent)', 'class': 'focus-svg-float-2' }),
          svgEl('circle', { cx: 222, cy: 52, r: 1.5, fill: '#f6cb72', 'class': 'focus-svg-float-3' }),
          svgEl('path', {
            d: 'M 278 104 L 279.8 108.2 L 284 110 L 279.8 111.8 L 278 116 L 276.2 111.8 L 272 110 L 276.2 108.2 Z',
            fill: '#e8b65a', opacity: isCelebrate ? '0.9' : '0.68', 'class': 'focus-svg-spark'
          })
        ];

    return h(sceneCls, { 'aria-hidden': 'true' }, [
      h('div.ft-layer.ft-layer-glow', glowExtras),
      h('div.ft-layer.ft-layer-hero', buildArtPair(kind)),
      h('div.ft-layer.ft-layer-dust', [
        svgEl('svg', {
          'class': 'ft-dust-svg',
          viewBox: isWelcome ? '0 0 380 260' : '0 0 360 240',
          'aria-hidden': 'true'
        }, dustNodes)
      ])
    ]);
  }

  /* 第二幕（pause）：45 分钟动态 SVG 刻度光环 + 传世黄铜玻璃流砂沙漏 */
  function buildPauseScene(sec) {
    var progress = Math.max(0, Math.min(1, (sec || 0) / RING_GOAL_SECONDS));
    var cx = 130, cy = 130, ringR = 100;
    var circum = 2 * Math.PI * ringR;
    var visualProg = sec > 0 ? Math.max(0.025, progress) : 0.012;
    var dashOffset = circum * (1 - visualProg);

    var endAngle = (-Math.PI / 2) + (visualProg * Math.PI * 2);
    var dotX = (cx + ringR * Math.cos(endAngle)).toFixed(2);
    var dotY = (cy + ringR * Math.sin(endAngle)).toFixed(2);

    var ticks = [];
    for (var i = 0; i < 12; i++) {
      var ang = (-Math.PI / 2) + (i / 12) * Math.PI * 2;
      var major = (i % 3 === 0);
      var r1 = major ? 113 : 115;
      var r2 = major ? 121 : 119.5;
      var lit = (i / 12) <= progress && sec > 0;
      ticks.push(svgEl('line', {
        x1: (cx + r1 * Math.cos(ang)).toFixed(2),
        y1: (cy + r1 * Math.sin(ang)).toFixed(2),
        x2: (cx + r2 * Math.cos(ang)).toFixed(2),
        y2: (cy + r2 * Math.sin(ang)).toFixed(2),
        stroke: lit ? '#f1be62' : 'var(--border-strong)',
        'stroke-width': major ? '2' : '1.2',
        'stroke-linecap': 'round',
        opacity: lit ? '0.92' : '0.45'
      }));
    }

    var defs = svgEl('defs', null, [
      svgEl('radialGradient', { id: 'fpLampGlow', cx: '50%', cy: '42%', r: '56%' }, [
        svgEl('stop', { offset: '0%', 'stop-color': '#f5c76b', 'stop-opacity': '0.26' }),
        svgEl('stop', { offset: '58%', 'stop-color': '#2c7a69', 'stop-opacity': '0.08' }),
        svgEl('stop', { offset: '100%', 'stop-color': '#2c7a69', 'stop-opacity': '0' })
      ]),
      svgEl('linearGradient', { id: 'fpRingGrad', x1: '0%', y1: '0%', x2: '100%', y2: '100%' }, [
        svgEl('stop', { offset: '0%', 'stop-color': '#79c9b1' }),
        svgEl('stop', { offset: '55%', 'stop-color': 'var(--accent)' }),
        svgEl('stop', { offset: '100%', 'stop-color': '#e9b75d' })
      ])
    ]);

    var ringSvg = svgEl('svg', {
      'class': 'focus-pause-svg',
      viewBox: '0 0 260 260',
      role: 'img',
      'aria-hidden': 'true'
    }, [
      defs,
      svgEl('circle', { cx: cx, cy: cy, r: 122, fill: 'url(#fpLampGlow)' }),
      svgEl('g', { 'class': 'focus-svg-ticks' }, ticks),
      svgEl('circle', {
        cx: cx, cy: cy, r: ringR, fill: 'none',
        stroke: 'var(--border)', 'stroke-width': '4.2', opacity: '0.62'
      }),
      svgEl('circle', {
        cx: cx, cy: cy, r: ringR, fill: 'none',
        stroke: 'url(#fpRingGrad)',
        'stroke-width': '5',
        'stroke-linecap': 'round',
        'stroke-dasharray': circum.toFixed(2),
        'stroke-dashoffset': dashOffset.toFixed(2),
        transform: 'rotate(-90 130 130)',
        'class': 'focus-svg-progress-arc'
      }),
      svgEl('circle', { cx: dotX, cy: dotY, r: 6.2, fill: '#f5c76b', opacity: '0.30' }),
      svgEl('circle', { cx: dotX, cy: dotY, r: 3.1, fill: '#f5c76b' }),
      svgEl('circle', {
        cx: cx, cy: cy, r: 84, fill: 'none',
        stroke: 'var(--accent)', 'stroke-width': '1.05', 'stroke-dasharray': '3 6', opacity: '0.42',
        'class': 'focus-svg-breath'
      }),
      svgEl('path', {
        d: 'M 48 64 L 50 68.5 L 54.5 70.5 L 50 72.5 L 48 77 L 46 72.5 L 41.5 70.5 L 46 68.5 Z',
        fill: '#f1be62', opacity: '0.78', 'class': 'focus-svg-spark'
      }),
      svgEl('circle', { cx: 212, cy: 196, r: 2.3, fill: 'var(--accent)', opacity: '0.68', 'class': 'focus-svg-spark' })
    ]);

    var dustSvg = svgEl('svg', {
      'class': 'ft-dust-svg',
      viewBox: '0 0 260 260',
      'aria-hidden': 'true'
    }, [
      svgEl('circle', { cx: 92, cy: 108, r: 1.8, fill: '#f7cf7d', 'class': 'focus-svg-float-1' }),
      svgEl('circle', { cx: 170, cy: 100, r: 1.5, fill: '#9cd6c1', 'class': 'focus-svg-float-2' }),
      svgEl('circle', { cx: 164, cy: 158, r: 1.6, fill: '#f7cf7d', 'class': 'focus-svg-float-3' })
    ]);

    return h('div.ft-scene.ft-scene-pause', { 'aria-hidden': 'true' }, [
      h('div.ft-layer.ft-layer-glow', [
        h('div.ft-pause-medallion-bg', { 'aria-hidden': 'true' })
      ]),
      h('div.ft-layer.ft-layer-hero.ft-pause-hero', buildArtPair('pause')),
      h('div.ft-pause-ring-layer', [ringSvg]),
      h('div.ft-layer.ft-layer-dust', [dustSvg])
    ]);
  }

  function subjectName(sid) {
    return (global.Subjects && Subjects.registry && Subjects.registry[sid] && Subjects.registry[sid].name) || '综合';
  }

  function makeSubjectPill(sid) {
    var pill = h('span.focus-welcome-subj', { 'data-subject': sid || '', text: subjectName(sid) });
    if (sid === 'chinese' && pill.style && typeof pill.style.setProperty === 'function') {
      pill.style.setProperty('--sc', '#e11d48');
      pill.style.setProperty('--sc-soft', 'rgba(251, 113, 133, 0.14)');
    }
    return pill;
  }

  function nextTagLabel(nextItem, doneCount, agendaInfo) {
    var activeBlock = agendaInfo && agendaInfo.activeBlock;
    var inActiveBlock = !!(activeBlock && nextItem && nextItem.focusBlock && nextItem.focusBlock.id === activeBlock.id);
    if (inActiveBlock) {
      if (global.StudyFlow && StudyFlow.isReview && StudyFlow.isReview(nextItem)) {
        return nextItem.reviewKind === 'consolidate'
          ? ('同科连堂 · 巩固复习（本块剩 ' + activeBlock.remaining + ' 节）')
          : ('同科连堂 · 轻量复习（本块剩 ' + activeBlock.remaining + ' 节）');
      }
      return '同科连堂 · 本块剩 ' + activeBlock.remaining + ' 节';
    }
    if (agendaInfo && agendaInfo.lastBlockFinished && nextItem && nextItem.focusBlock) {
      return '本块已学完 · 下一块：专注块 ' + nextItem.focusBlock.index;
    }
    if (global.StudyFlow && StudyFlow.isReview && StudyFlow.isReview(nextItem)) {
      return nextItem.reviewKind === 'consolidate' ? '下一节 · 巩固复习' : '下一节 · 轻量复习';
    }
    if (nextItem.focusBlock && nextItem.focusBlock.size >= 2 && nextItem.focusBlock.pos > 1) {
      return '同科连堂 · 第 ' + nextItem.focusBlock.pos + '/' + nextItem.focusBlock.size + ' 节';
    }
    if (nextItem.focusBlock && doneCount > 0) {
      return '换科换脑 · 专注块 ' + nextItem.focusBlock.index;
    }
    return '下一节待学';
  }

  /* 单题跨考点错题归属提示条（英语与五科共用，零膨胀 pages-library.js） */
  function crossLessonRouteNotice(info) {
    if (!info || !info.targetKid) return null;
    var subj = info.targetSubject || '';
    var kid = String(info.targetKid);
    var title = info.targetTitle ? String(info.targetTitle).trim() : '';
    if (!title && global.Subjects && typeof Subjects.card === 'function') {
      var card = Subjects.card(subj, kid);
      title = (card && (card.nameCn || card.title)) || '';
    }
    if (!title) title = kid;
    var learned = !!info.targetLearned;
    var copy = learned
      ? ('本题主考点归属《' + title + '》，已自动转入该课巩固，不影响本课复习节奏。')
      : ('本题主考点《' + title + '》尚未学到，已暂存待学完该课后回顾，不影响本课复习节奏。');
    var children = [
      h('span.cross-lesson-route-dot', { 'data-subject': subj, 'aria-hidden': 'true' }),
      h('span.cross-lesson-route-text', { text: copy })
    ];
    if (learned) {
      var openTarget = typeof info.onOpenTarget === 'function'
        ? info.onOpenTarget
        : function () {
            if (global.LearningUI && typeof LearningUI.openCourse === 'function') {
              LearningUI.openCourse(subj || (global.Subjects && Subjects.active ? Subjects.active() : ''), kid);
            }
          };
      children.push(h('button.cross-lesson-route-link', {
        type: 'button',
        text: '查看《' + title + '》',
        onclick: openTarget
      }));
    }
    return h('div.cross-lesson-route-notice' + (learned ? '.is-learned' : '.is-unlearned'), {
      role: 'note',
      'data-target-kid': kid
    }, children);
  }

  function buildPolicyNotesNode(opts) {
    if (!opts) return null;
    var rows = [];
    if (opts.cooldownNotice) {
      var cd = opts.cooldownNotice;
      var cdText = typeof cd === 'string'
        ? cd.trim()
        : (cd.text && String(cd.text).trim()) ||
          ('本课已连续巩固' + (cd.failStreak ? (' ' + cd.failStreak + ' 轮') : '多轮') + '，先歇 ' + (cd.days || 5) + ' 天再清爽复核核心题，不急着死磕。');
      if (cdText) {
        rows.push(h('div.completion-policy-note.is-cooldown', [
          h('span.completion-policy-dot', { 'aria-hidden': 'true' }),
          h('span', { text: cdText })
        ]));
      }
    }
    var routed = Array.isArray(opts.routedOut) ? opts.routedOut.filter(Boolean) : [];
    if (routed.length) {
      var totalCount = 0;
      var labels = [];
      for (var ri = 0; ri < routed.length; ri++) {
        var r = routed[ri];
        var cnt = Math.max(1, Number(r.count) || 1);
        totalCount += cnt;
        var rTitle = r.title || '';
        if (!rTitle && r.kid && global.Subjects && typeof Subjects.card === 'function') {
          var rc = Subjects.card(r.subject || '', r.kid);
          rTitle = (rc && (rc.nameCn || rc.title)) || r.kid;
        }
        labels.push('《' + (rTitle || '相关课程') + '》' + (r.learned === false ? '（待学完后回顾）' : ''));
      }
      rows.push(h('div.completion-policy-note.is-routed', [
        h('span.completion-policy-dot', { 'aria-hidden': 'true' }),
        h('span', { text: '已转交其他课巩固（' + totalCount + ' 题）：' + labels.join('、') })
      ]));
    }
    return rows.length ? h('div.completion-policy-notes', rows) : null;
  }

  /* 下一节焦点卡与行动区（专注模式与普通模式统一视觉） */
  function renderCompletionActions(opts) {
    opts = opts || {};
    var isFocus = !!opts.isFocus;
    var plan = global.StudyFlow && typeof StudyFlow.plan === 'function' ? StudyFlow.plan() : null;
    var items = (plan && Array.isArray(plan.items)) ? plan.items : [];
    var doneCount = 0;
    for (var i = 0; i < items.length; i++) {
      if (StudyFlow.done(items[i])) doneCount += 1;
    }
    var agendaInfo = (global.StudyFlow && typeof StudyFlow.nextAgendaPreview === 'function')
      ? StudyFlow.nextAgendaPreview()
      : null;
    var nextItem = agendaInfo ? agendaInfo.nextItem : null;
    if (!nextItem) {
      for (var j = 0; j < items.length; j++) {
        if (!StudyFlow.done(items[j])) { nextItem = items[j]; break; }
      }
    }

    var onReview = opts.onReview;
    var reviewLabel = opts.reviewLabel || '回看讲解';

    if (nextItem && (isFocus ? typeof opts.onNext === 'function' : !!global.StudyUI)) {
      var openItemFallback = function (item) {
        if (!item) return;
        if (global.StudyFlow && typeof StudyFlow.trackActiveItem === 'function') {
          StudyFlow.trackActiveItem(item);
        }
        if (StudyFlow.isReview && StudyFlow.isReview(item) && typeof StudyUI.startReview === 'function') {
          StudyUI.startReview(item);
        } else if (typeof StudyUI.run === 'function') {
          StudyUI.run(item);
        }
      };

      var triggerNext = function () {
        var liveNext = nextItem;
        if (liveNext && global.StudyFlow && typeof StudyFlow.done === 'function' && StudyFlow.done(liveNext)) {
          liveNext = (global.StudyFlow && typeof StudyFlow.nextAgendaItem === 'function')
            ? StudyFlow.nextAgendaItem()
            : null;
        }
        if (typeof opts.onNext === 'function') { opts.onNext(liveNext); return; }
        openItemFallback(liveNext);
      };

      var primaryText = (agendaInfo && agendaInfo.lastBlockFinished) ? '开始下一块' : '继续下一节';
      var primaryBtn = h('button.btn.primary.focus-welcome-cta' + (isFocus ? '.focus-next-btn' : ''), {
        type: 'button',
        onclick: function () { triggerNext(); }
      }, [
        h('span', { text: primaryText }),
        h('span.focus-welcome-cta-arrow', { text: '→', 'aria-hidden': 'true' })
      ]);

      /* 当前专注块已全部学完（换块节点）时，列出今日其余未完成大课专注块供一键切换 */
      var altBlocksNode = null;
      var inActiveBlock = !!(agendaInfo && agendaInfo.activeBlock && nextItem.focusBlock && nextItem.focusBlock.id === agendaInfo.activeBlock.id);
      if (!inActiveBlock && agendaInfo && Array.isArray(agendaInfo.remainingBlocks) && agendaInfo.remainingBlocks.length > 1) {
        var nextBlockId = (nextItem.focusBlock && nextItem.focusBlock.id) || '';
        var nextSubj = nextItem.subject || '';
        var seenAltSubj = Object.create(null);
        if (nextSubj) seenAltSubj[nextSubj] = true;
        var altBlocks = [];
        for (var ai = 0; ai < agendaInfo.remainingBlocks.length; ai++) {
          var candBlk = agendaInfo.remainingBlocks[ai];
          if (!candBlk || candBlk.id === nextBlockId || !candBlk.nextItem) continue;
          if (seenAltSubj[candBlk.subject]) continue;
          seenAltSubj[candBlk.subject] = true;
          altBlocks.push(candBlk);
        }
        if (altBlocks.length) {
          var altBtns = altBlocks.map(function (blk) {
            return h('button.completion-alt-block-btn', {
              type: 'button',
              'data-subject': blk.subject,
              'data-block-id': blk.id,
              title: blk.nextItem.title ? (subjectName(blk.subject) + ' · ' + blk.nextItem.title) : subjectName(blk.subject),
              onclick: function () {
                if (typeof opts.onSwitchBlock === 'function') {
                  opts.onSwitchBlock(blk);
                  return;
                }
                if (global.StudyFlow && typeof StudyFlow.selectFocusBlock === 'function') {
                  StudyFlow.selectFocusBlock(blk.id, blk.nextItem.id);
                }
                openItemFallback(blk.nextItem);
              }
            }, [
              h('span.focus-block-pill-dot', { 'aria-hidden': 'true' }),
              h('span', { text: subjectName(blk.subject) + ' · ' + blk.remaining + '节' })
            ]);
          });
          altBlocksNode = h('div.completion-alt-blocks', [
            h('span.completion-alt-blocks-lbl', { text: '或改学其它大课' }),
            h('div.completion-alt-blocks-list', altBtns)
          ]);
        }
      }

      var secLinks = [];
      if (typeof onReview === 'function') {
        secLinks.push(h('button.completion-sec-link', { type: 'button', text: reviewLabel, onclick: onReview }));
      }
      if (isFocus && typeof opts.onPause === 'function') {
        secLinks.push(h('button.completion-sec-link', { type: 'button', text: '暂停 / 退出（ESC）', onclick: opts.onPause }));
      } else {
        secLinks.push(h('button.completion-sec-link', { type: 'button', text: '返回今日安排', onclick: function () { App.go('today'); } }));
      }

      return h('div.completion-next-stage' + (isFocus ? '.focus-completion-actions' : '.science-completion-flow'), [
        h('div.completion-next-strip' + (isFocus ? '.focus-next-preview' : ''), { 'data-subject': nextItem.subject }, [
          h('div.completion-next-head', [
            h('span.completion-next-tag' + (isFocus ? '.focus-next-tag' : ''), { text: nextTagLabel(nextItem, doneCount, agendaInfo) }),
            items.length > 0 ? h('span.completion-next-progress', { text: '今日 ' + doneCount + ' / ' + items.length }) : null
          ]),
          h('div.completion-next-meta-row', [
            makeSubjectPill(nextItem.subject),
            nextItem.minutes ? h('span.completion-next-dur', { text: '约 ' + nextItem.minutes + ' 分钟' }) : null
          ]),
          h('strong.completion-next-title' + (isFocus ? '.focus-next-title' : ''), { text: nextItem.title || '下一项任务' })
        ]),
        h('div.completion-primary-wrap', [primaryBtn]),
        altBlocksNode,
        h('div.completion-secondary-links', secLinks)
      ]);
    }

    if (items.length > 0 && doneCount >= items.length) {
      var celebMeta = isFocus && typeof opts.elapsedMinutes === 'number'
        ? ('本次已专注 ' + opts.elapsedMinutes + ' 分钟 · 今日 ' + doneCount + ' / ' + items.length + ' 项')
        : '合上书桌好好休息，或回看今日要点';
      var doneBtn = h('button.btn.primary.focus-welcome-cta' + (isFocus ? '.focus-next-btn' : ''), {
        type: 'button',
        onclick: function () {
          if (typeof opts.onAllDone === 'function') opts.onAllDone();
          else App.go('today');
        }
      }, [
        h('span', { text: '返回今天，查看今日成果' }),
        h('span.focus-welcome-cta-arrow', { text: '→', 'aria-hidden': 'true' })
      ]);
      var doneLinks = typeof onReview === 'function'
        ? [h('button.completion-sec-link', { type: 'button', text: reviewLabel, onclick: onReview })]
        : [];
      return h('div.completion-next-stage' + (isFocus ? '.focus-completion-actions' : '.science-completion-flow'), [
        h('div.completion-next-strip' + (isFocus ? '.focus-next-preview' : '') + '.is-celebrate', [
          h('div.completion-next-head', [
            h('span.completion-next-tag' + (isFocus ? '.focus-next-tag' : ''), { text: '今日达成' })
          ]),
          h('strong.completion-next-title' + (isFocus ? '.focus-next-title' : ''), { text: '今天安排的 ' + items.length + ' 项课程已全部完成' }),
          h('span.completion-next-meta' + (isFocus ? '.focus-next-meta' : ''), { text: celebMeta })
        ]),
        h('div.completion-primary-wrap', [doneBtn]),
        doneLinks.length ? h('div.completion-secondary-links', doneLinks) : null
      ]);
    }

    var fallbackBtn = h('button.btn.primary.focus-welcome-cta' + (isFocus ? '.focus-next-btn' : ''), {
      type: 'button',
      onclick: function () {
        if (typeof opts.onAllDone === 'function') opts.onAllDone();
        else App.go('today');
      }
    }, [
      h('span', { text: '返回今日安排' }),
      h('span.focus-welcome-cta-arrow', { text: '→', 'aria-hidden': 'true' })
    ]);
    var fallbackLinks = typeof onReview === 'function'
      ? [h('button.completion-sec-link', { type: 'button', text: reviewLabel, onclick: onReview })]
      : [];
    return h('div.completion-next-stage' + (isFocus ? '.focus-completion-actions' : '.science-completion-flow'), [
      h('div.completion-primary-wrap', [fallbackBtn]),
      fallbackLinks.length ? h('div.completion-secondary-links', fallbackLinks) : null
    ]);
  }

  function compactDueLabel(dueDate) {
    if (!dueDate) return '按计划安排';
    var today = global.Physics && Physics.dayKey ? Physics.dayKey() : '';
    var tomorrow = global.Physics && Physics.dayKey ? Physics.dayKey(1) : '';
    var dayAfter = global.Physics && Physics.dayKey ? Physics.dayKey(2) : '';
    if (dueDate === today) return '今天';
    if (dueDate === tomorrow) return '明天';
    if (dueDate === dayAfter) return '后天';
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dueDate));
    return m ? (Number(m[2]) + '月' + Number(m[3]) + '日') : String(dueDate);
  }

  /* 第三幕：极简三段式结课过渡页（六科共用） */
  function renderLessonCompletion(opts) {
    opts = opts || {};
    var plan = global.StudyFlow && typeof StudyFlow.plan === 'function' ? StudyFlow.plan() : null;
    var items = (plan && Array.isArray(plan.items)) ? plan.items : [];
    var hasNext = items.some(function (it) { return !StudyFlow.done(it); });
    var allDone = items.length > 0 && !hasNext;
    var doubts = !!opts.doubts;
    var isUnified = !!opts.isUnified;
    var isReview = !!opts.isReview;

    var sceneNode = buildScene('complete', { celebrate: allDone, needsReview: doubts });

    var pills = [];
    var qTotal = Number(opts.totalQuestions || 0);
    var qSub = Number(opts.submittedCount || 0);
    var wrongCnt = Number(opts.wrongCount || 0);
    var hintCnt = Number(opts.usedHintCount || 0);

    var practiceText = '';
    var practiceTone = doubts ? 'warn' : 'ok';
    if (isUnified) {
      if (qTotal > 0) {
        if (doubts) {
          practiceText = '练习 ' + qSub + '/' + qTotal + (wrongCnt > 0 ? (' · ' + wrongCnt + ' 题待巩固') : ' · 含待巩固');
        } else if (hintCnt > 0) {
          practiceText = '练习 ' + qSub + '/' + qTotal + ' · ' + hintCnt + ' 题用提示';
          practiceTone = 'warn';
        } else {
          practiceText = '练习 ' + qSub + '/' + qTotal + (opts.verificationText || (opts.routedOut || []).length || opts.cooldownNotice ? '' : ' 全对');
        }
      } else {
        practiceText = '本课已完成';
      }
    } else {
      practiceText = opts.feeling ? ('自评：' + opts.feeling) : (qTotal > 0 ? ('练习 ' + qSub + '/' + qTotal + ' 题') : '本课已完成');
    }
    pills.push(h('span.completion-fact-pill.is-' + practiceTone, [
      h('span.completion-fact-dot', { 'aria-hidden': 'true' }),
      h('span', { text: practiceText })
    ]));

    if (opts.dueDate) {
      pills.push(h('span.completion-fact-pill', [
        h('span.completion-fact-k', { text: '下次复习' }),
        h('strong.completion-fact-v', { text: compactDueLabel(opts.dueDate) })
      ]));
    }

    var star = global.StarMap && StarMap.starInfo ? StarMap.starInfo(opts.subject, opts.kid) : null;
    if (star) {
      var starShort = { lit: '已点亮', glimmer: '微光积累', dark: '待点亮', dormant: '旧版课' }[star.state] || star.state;
      var starTone = star.state === 'lit' ? 'ok' : (star.state === 'glimmer' ? 'accent' : 'muted');
      pills.push(h('span.completion-fact-pill.is-' + starTone, [
        h('span.completion-fact-k', { text: '星图' }),
        h('strong.completion-fact-v', { text: starShort })
      ]));
    }

    var eyebrowText = (opts.subjectName || '') + (opts.round ? (' · 第 ' + opts.round + ' 轮' + (isReview ? '复习' : '')) : '');
    var titleText = (isReview ? '复习完成' : '本课完成') + (doubts ? ' · 待巩固' : '');

    var actionsNode = (global.LearningUI && typeof LearningUI.completionActions === 'function')
      ? LearningUI.completionActions(opts.onReview, opts.reviewLabel || '回看讲解')
      : renderCompletionActions({ onReview: opts.onReview, reviewLabel: opts.reviewLabel || '回看讲解' });

    var policyNotesNode = buildPolicyNotesNode(opts);
    var stagePanel = h('article.science-completion-panel.is-minimal-stage', [
      eyebrowText ? h('div.completion-eyebrow-pill', [
        h('span.completion-eyebrow-dot', { 'data-subject': opts.subject || '', 'aria-hidden': 'true' }),
        h('span', { text: eyebrowText })
      ]) : null,
      h('div.completion-hero-art', [sceneNode]),
      h('h2.completion-stage-title', { text: titleText }),
      h('p.science-completion-course', { text: opts.title || '' }),
      opts.verificationText ? h('p.science-completion-course', { text: opts.verificationText }) : null,
      pills.length ? h('div.completion-fact-pills', pills) : null,
      policyNotesNode,
      isUnified && global.LearningUI && LearningUI.examMethodRecap ? LearningUI.examMethodRecap(opts.kid, opts.responses) : null,
      opts.extraNode || null,
      actionsNode
    ]);

    var wrap = h('div.science-completion.is-minimal-completion', [stagePanel]);
    bindSlot('completion', wrap, sceneNode);
    return wrap;
  }

  /* ---------------- 五套微立体器物浮雕空状态徽章 SVG ---------------- */
  var emptyUidSeq = 0;

  function resolveEmptyKind(iconOrKind) {
    var s = String(iconOrKind || '').trim();
    if (s === 'done' || s === '✓' || s === '✔') return 'done';
    if (s === 'search' || s === '⌕' || s === '🔍') return 'search';
    if (s === 'doubt' || s === '?' || s === '？') return 'doubt';
    if (s === 'start' || s === '↗' || s === '◈' || s === '▤' || s === '▣' || s === '▦') return 'start';
    return 'empty';
  }

  function buildEmptyBadge(iconOrKind, opts) {
    opts = opts || {};
    var kind = resolveEmptyKind(iconOrKind);
    var sizeCls = opts.compact ? '.is-compact' : '';
    var uid = 'esg' + (++emptyUidSeq);
    var d = doc();
    if (!d || typeof d.createElementNS !== 'function') {
      return h('span.es-badge-fallback', { text: iconOrKind || '○', 'aria-hidden': 'true' });
    }

    var defsChildren = [
      svgEl('radialGradient', { id: uid + 'Halo', cx: '50%', cy: '44%', r: '52%' }, [
        svgEl('stop', { offset: '0%', 'stop-color': kind === 'done' ? '#5bb697' : '#f4c76e', 'stop-opacity': kind === 'done' ? '0.26' : '0.30' }),
        svgEl('stop', { offset: '62%', 'stop-color': '#1a5e52', 'stop-opacity': '0.07' }),
        svgEl('stop', { offset: '100%', 'stop-color': '#1a5e52', 'stop-opacity': '0' })
      ]),
      svgEl('linearGradient', { id: uid + 'Jade', x1: '18%', y1: '10%', x2: '82%', y2: '92%' }, [
        svgEl('stop', { offset: '0%', 'stop-color': '#8fd1b8' }),
        svgEl('stop', { offset: '48%', 'stop-color': '#2f8270' }),
        svgEl('stop', { offset: '100%', 'stop-color': '#184e43' })
      ]),
      svgEl('linearGradient', { id: uid + 'Brass', x1: '0%', y1: '0%', x2: '100%', y2: '100%' }, [
        svgEl('stop', { offset: '0%', 'stop-color': '#fae0a0' }),
        svgEl('stop', { offset: '52%', 'stop-color': '#d8a042' }),
        svgEl('stop', { offset: '100%', 'stop-color': '#96651c' })
      ]),
      svgEl('linearGradient', { id: uid + 'Paper', x1: '10%', y1: '0%', x2: '90%', y2: '100%' }, [
        svgEl('stop', { offset: '0%', 'stop-color': '#fffdf8' }),
        svgEl('stop', { offset: '60%', 'stop-color': '#f3ede0' }),
        svgEl('stop', { offset: '100%', 'stop-color': '#dfd6c2' })
      ]),
      svgEl('linearGradient', { id: uid + 'Porc', x1: '15%', y1: '10%', x2: '85%', y2: '90%' }, [
        svgEl('stop', { offset: '0%', 'stop-color': '#fbfbf7' }),
        svgEl('stop', { offset: '55%', 'stop-color': '#ddebe5' }),
        svgEl('stop', { offset: '100%', 'stop-color': '#b0cfc3' })
      ])
    ];

    var art = [
      svgEl('defs', null, defsChildren),
      svgEl('circle', { cx: 44, cy: 42, r: 38, fill: 'url(#' + uid + 'Halo)', 'class': 'es-svg-halo' }),
      svgEl('ellipse', { cx: 44, cy: 73, rx: 24, ry: 4.5, fill: 'rgba(18,38,33,0.12)', 'class': 'es-svg-shadow' })
    ];

    if (kind === 'done') {
      /* 青玉立体圆印 + 嫩竹叶 + 鎏金勾印 */
      art.push(
        svgEl('circle', { cx: 44, cy: 45, r: 23.5, fill: '#123e35', opacity: '0.45' }),
        svgEl('circle', { cx: 44, cy: 42, r: 23, fill: 'url(#' + uid + 'Jade)', stroke: 'rgba(255,255,255,0.42)', 'stroke-width': '1.2' }),
        svgEl('path', { d: 'M 28 31 A 20 20 0 0 1 58 28', fill: 'none', stroke: 'rgba(255,255,255,0.45)', 'stroke-width': '1.8', 'stroke-linecap': 'round' }),
        svgEl('circle', { cx: 44, cy: 42, r: 17.5, fill: 'none', stroke: 'url(#' + uid + 'Brass)', 'stroke-width': '1.1', opacity: '0.78' }),
        svgEl('path', { d: 'M 35 42.5 L 41.2 48.6 L 54 35.6', fill: 'none', stroke: 'rgba(18,38,33,0.28)', 'stroke-width': '4.4', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
        svgEl('path', { d: 'M 35 41.5 L 41.2 47.6 L 54 34.6', fill: 'none', stroke: 'url(#' + uid + 'Brass)', 'stroke-width': '3.6', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
        svgEl('path', { d: 'M 57 62 C 63 54 71 53 75 56 C 70 61 63 63 57 62 Z', fill: '#4fa387' }),
        svgEl('path', { d: 'M 56 62 C 62 63 68 67 71 71 C 64 71 58 67 56 62 Z', fill: '#2a7562' }),
        svgEl('path', { d: 'M 68 20 L 69.5 23.2 L 72.7 24.7 L 69.5 26.2 L 68 29.4 L 66.5 26.2 L 63.3 24.7 L 66.5 23.2 Z', fill: '#f2c161', opacity: '0.88' })
      );
    } else if (kind === 'search') {
      /* 叠放宣纸书笺 + 拉丝黄铜透光放大镜 */
      art.push(
        svgEl('rect', { x: 18, y: 20, width: 32, height: 40, rx: 5, fill: '#d6ccb8', transform: 'rotate(-7 34 40)' }),
        svgEl('rect', { x: 20, y: 18, width: 32, height: 40, rx: 5, fill: 'url(#' + uid + 'Paper)', stroke: 'rgba(26,94,82,0.20)', 'stroke-width': '1.1', transform: 'rotate(-3 36 38)' }),
        svgEl('line', { x1: 27, y1: 29, x2: 43, y2: 28, stroke: 'rgba(26,94,82,0.28)', 'stroke-width': '1.6', 'stroke-linecap': 'round' }),
        svgEl('line', { x1: 27.5, y1: 36, x2: 41, y2: 35, stroke: 'rgba(26,94,82,0.22)', 'stroke-width': '1.5', 'stroke-linecap': 'round' }),
        svgEl('line', { x1: 28, y1: 43, x2: 38, y2: 42.3, stroke: 'rgba(26,94,82,0.18)', 'stroke-width': '1.5', 'stroke-linecap': 'round' }),
        /* 放大镜手柄与黄铜镜框 */
        svgEl('path', { d: 'M 57 54 L 68 65', stroke: '#1d5e51', 'stroke-width': '6', 'stroke-linecap': 'round' }),
        svgEl('path', { d: 'M 57 54 L 68 65', stroke: 'url(#' + uid + 'Brass)', 'stroke-width': '2.2', 'stroke-linecap': 'round', opacity: '0.75' }),
        svgEl('circle', { cx: 48, cy: 44, r: 15, fill: 'rgba(232,246,241,0.52)', stroke: 'url(#' + uid + 'Brass)', 'stroke-width': '3.4' }),
        svgEl('circle', { cx: 48, cy: 44, r: 11.5, fill: 'none', stroke: 'rgba(255,255,255,0.68)', 'stroke-width': '1.1' }),
        svgEl('path', { d: 'M 40 38 A 9.5 9.5 0 0 1 51 35', fill: 'none', stroke: '#ffffff', 'stroke-width': '2', 'stroke-linecap': 'round', opacity: '0.82' })
      );
    } else if (kind === 'doubt') {
      /* 宣纸微卷折笺 + 暖金灵光星芒问号徽珠 */
      art.push(
        svgEl('path', { d: 'M 22 22 C 22 19 24.5 17 27.5 17 L 53 17 L 64 28 L 64 62 C 64 65 61.5 67 58.5 67 L 27.5 67 C 24.5 67 22 65 22 62 Z', fill: 'url(#' + uid + 'Paper)', stroke: 'rgba(26,94,82,0.22)', 'stroke-width': '1.15' }),
        svgEl('path', { d: 'M 53 17 L 53 24.5 C 53 26.5 54.5 28 56.5 28 L 64 28 Z', fill: '#dfd3bc', stroke: 'rgba(26,94,82,0.18)', 'stroke-width': '0.9' }),
        svgEl('rect', { x: 28, y: 13.5, width: 10, height: 6.5, rx: 3, fill: 'url(#' + uid + 'Jade)' }),
        svgEl('line', { x1: 30, y1: 35, x2: 52, y2: 35, stroke: 'rgba(26,94,82,0.24)', 'stroke-width': '1.6', 'stroke-linecap': 'round' }),
        svgEl('line', { x1: 30, y1: 43, x2: 49, y2: 43, stroke: 'rgba(26,94,82,0.18)', 'stroke-width': '1.5', 'stroke-linecap': 'round' }),
        svgEl('line', { x1: 30, y1: 51, x2: 43, y2: 51, stroke: 'rgba(26,94,82,0.16)', 'stroke-width': '1.5', 'stroke-linecap': 'round' }),
        svgEl('circle', { cx: 61, cy: 56, r: 12.5, fill: 'url(#' + uid + 'Brass)', stroke: 'rgba(255,255,255,0.6)', 'stroke-width': '1.1' }),
        svgEl('path', { d: 'M 58.2 52.8 C 58.2 50.8 59.5 49.6 61.2 49.6 C 63 49.6 64.2 50.7 64.2 52.2 C 64.2 53.6 63.1 54.4 61.9 55.1 C 61.3 55.5 61.1 56 61.1 56.9', fill: 'none', stroke: '#fffdf7', 'stroke-width': '2.1', 'stroke-linecap': 'round' }),
        svgEl('circle', { cx: 61.1, cy: 60.5, r: 1.35, fill: '#fffdf7' }),
        svgEl('path', { d: 'M 17 28 L 18.2 30.8 L 21 32 L 18.2 33.2 L 17 36 L 15.8 33.2 L 13 32 L 15.8 30.8 Z', fill: '#f2c161', opacity: '0.85' })
      );
    } else if (kind === 'start') {
      /* 3/4 立体精装待翻小书卷 + 深青黄铜钢笔 */
      art.push(
        /* 书底厚页与封底 */
        svgEl('path', { d: 'M 17 48 L 43 34 L 71 45 L 45 61 Z', fill: '#174b40' }),
        svgEl('path', { d: 'M 19 45.5 L 45 58.5 L 69 44 L 69 49.5 L 45 64 L 19 51 Z', fill: 'url(#' + uid + 'Paper)', stroke: 'rgba(26,94,82,0.22)', 'stroke-width': '0.9' }),
        /* 书顶竹青封面 */
        svgEl('path', { d: 'M 17 42.5 L 43 28.5 L 71 39.5 L 45 55.5 Z', fill: 'url(#' + uid + 'Jade)', stroke: 'rgba(255,255,255,0.34)', 'stroke-width': '1' }),
        svgEl('path', { d: 'M 25 42 L 43 32.5 L 61 39.5', fill: 'none', stroke: 'rgba(255,255,255,0.36)', 'stroke-width': '1.2', 'stroke-linecap': 'round' }),
        /* 鎏金丝带书签 */
        svgEl('path', { d: 'M 51 54 L 55 51.5 L 55 66 L 53 63.8 L 51 66 Z', fill: 'url(#' + uid + 'Brass)' }),
        /* 右上轻斜深青黄铜钢笔 */
        svgEl('path', { d: 'M 47 21 L 67 27', stroke: '#195448', 'stroke-width': '4.4', 'stroke-linecap': 'round' }),
        svgEl('path', { d: 'M 42 19.5 L 48 21.3', stroke: 'url(#' + uid + 'Brass)', 'stroke-width': '2.4', 'stroke-linecap': 'round' }),
        svgEl('circle', { cx: 23, cy: 27, r: 2, fill: '#f2c161', opacity: '0.82' })
      );
    } else {
      /* 温润影青素瓷圆盘 + 远山与竹影小景 */
      art.push(
        svgEl('circle', { cx: 44, cy: 44.5, r: 24.5, fill: 'rgba(24,62,54,0.16)' }),
        svgEl('circle', { cx: 44, cy: 42, r: 24, fill: 'url(#' + uid + 'Porc)', stroke: 'rgba(255,255,255,0.72)', 'stroke-width': '1.3' }),
        svgEl('circle', { cx: 44, cy: 42, r: 18.5, fill: 'none', stroke: 'rgba(26,94,82,0.18)', 'stroke-width': '1' }),
        svgEl('path', { d: 'M 26 48 Q 35 37 44 43 T 62 46 L 62 50 A 20 20 0 0 1 26 50 Z', fill: '#4e9b84', opacity: '0.42' }),
        svgEl('path', { d: 'M 30 51 Q 41 42 52 48 L 58 51 A 19 19 0 0 1 30 51 Z', fill: '#256c5b', opacity: '0.58' }),
        svgEl('circle', { cx: 52, cy: 32, r: 3.8, fill: 'url(#' + uid + 'Brass)', opacity: '0.88' }),
        svgEl('path', { d: 'M 29 30 A 18 18 0 0 1 54 25', fill: 'none', stroke: 'rgba(255,255,255,0.68)', 'stroke-width': '1.6', 'stroke-linecap': 'round' })
      );
    }

    return h('div.es-badge.is-' + kind + sizeCls, { 'aria-hidden': 'true' }, [
      svgEl('svg', { 'class': 'es-badge-svg', viewBox: '0 0 88 88', 'aria-hidden': 'true' }, art)
    ]);
  }

  /* 错题补习极简三段式完成页（与正课结课页 100% 统一视觉语言） */
  function renderRemediationCompletion(opts) {
    opts = opts || {};
    var plan = global.StudyFlow && typeof StudyFlow.plan === 'function' ? StudyFlow.plan() : null;
    var items = (plan && Array.isArray(plan.items)) ? plan.items : [];
    var hasNext = items.some(function (it) { return !StudyFlow.done(it); });
    var allDone = items.length > 0 && !hasNext;
    var doubts = !!opts.doubts;
    var parked = !!opts.parked;
    var needsReview = doubts || parked;

    var sceneNode = buildScene('complete', { celebrate: allDone && !needsReview, needsReview: needsReview });

    var pills = [];
    if (opts.resultLabel) {
      pills.push(h('span.completion-fact-pill.is-' + (needsReview ? 'warn' : 'ok'), [
        h('span.completion-fact-dot', { 'aria-hidden': 'true' }),
        h('span', { text: opts.resultLabel })
      ]));
    }
    if (opts.nextText) {
      pills.push(h('span.completion-fact-pill', [
        h('span.completion-fact-k', { text: '下次再测' }),
        h('strong.completion-fact-v', { text: opts.nextText })
      ]));
    }
    pills.push(h('span.completion-fact-pill.is-' + (opts.included ? 'ok' : 'muted'), [
      h('strong.completion-fact-v', { text: opts.included ? '已记入今日完成任务' : '补习记录已保存' })
    ]));

    var actionsNode = (global.LearningUI && typeof LearningUI.completionActions === 'function')
      ? LearningUI.completionActions(opts.onReview, opts.reviewLabel || '回看这次补习')
      : renderCompletionActions({ onReview: opts.onReview, reviewLabel: opts.reviewLabel || '回看这次补习' });

    var eyebrowText = (opts.subjectName || '') + (opts.sourceTitle ? (' · ' + opts.sourceTitle) : '');
    var stagePanel = h('article.science-completion-panel.is-minimal-stage', [
      eyebrowText ? h('div.completion-eyebrow-pill', [
        h('span.completion-eyebrow-dot' + (needsReview ? '.needs-review' : ''), { 'data-subject': opts.subject || '', 'aria-hidden': 'true' }),
        h('span', { text: eyebrowText })
      ]) : null,
      h('div.completion-hero-art', [sceneNode]),
      h('h2.completion-stage-title', { text: opts.title || '本次补习已完成' }),
      h('p.science-completion-course', { text: opts.courseTitle || '这道题的补习' }),
      h('div.completion-fact-pills', pills),
      actionsNode
    ]);

    var wrap = h('div.science-completion.is-minimal-completion', [stagePanel]);
    bindSlot('completion', wrap, sceneNode);
    return wrap;
  }

  if (global.PageLifecycle && typeof PageLifecycle.registerPageCleanup === 'function') {
    PageLifecycle.registerPageCleanup('transition-scenes-completion', {
      stayOn: ['scienceCompletion', 'englishCompletion', 'remediationCompletion']
    }, function () { clearSlot('completion'); });
  }

  global.TransitionScenes = {
    buildScene: buildScene,
    buildPauseScene: buildPauseScene,
    buildEmptyBadge: buildEmptyBadge,
    bindSlot: bindSlot,
    clearSlot: clearSlot,
    clearAll: clearAll,
    crossLessonRouteNotice: crossLessonRouteNotice,
    renderCompletionActions: renderCompletionActions,
    renderLessonCompletion: renderLessonCompletion,
    renderRemediationCompletion: renderRemediationCompletion
  };
})(window);
