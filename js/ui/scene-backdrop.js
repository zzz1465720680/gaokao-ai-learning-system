/* ==========================================================================
   scene-backdrop.js — 6 景全窗口手绘水彩画卷 + 活画微动效 + 正课静止绿竹角饰控制器
   严格 ES5 IIFE，零外部依赖，完整对齐 #41 DOM/CSS 契约：
     - html[data-scene-art="true|false"]
     - body[data-scene-mode="full|calm"] / body[data-scene-page="<scene>"] / body.scene-paused
     - #sceneBackdrop（.scene-layer-a/b 双层交叉淡入 + .scene-wash + 6 景 .scene-fx[data-fx]）
     - #lessonBambooAccent（宽屏 >= 1180px 护眼区极远空白角静止淡墨绿竹内联 SVG）
   ========================================================================== */
(function (global) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var ASSET_VERSION = '20261209-banana3-25d-4';
  var VALID_CLARITY = { clear: true, balanced: true, calm: true };

  var TODAY_25D_LAYERS = {
    day: {
      l0: 'assets/scenes/today-25d/l0-sky-day.webp?v=' + ASSET_VERSION,
      l1: 'assets/scenes/today-25d/l1-walls-day.webp?v=' + ASSET_VERSION,
      l2Left: 'assets/scenes/today-25d/l2-flora-left-day.webp?v=' + ASSET_VERSION,
      l2Right: 'assets/scenes/today-25d/l2-flora-right-day.webp?v=' + ASSET_VERSION,
      l3: 'assets/scenes/today-25d/l3-frame-day.webp?v=' + ASSET_VERSION
    },
    night: {
      l0: 'assets/scenes/today-25d/l0-sky-night.webp?v=' + ASSET_VERSION,
      l1: 'assets/scenes/today-25d/l1-walls-night.webp?v=' + ASSET_VERSION,
      l2Left: 'assets/scenes/today-25d/l2-flora-left-night.webp?v=' + ASSET_VERSION,
      l2Right: 'assets/scenes/today-25d/l2-flora-right-night.webp?v=' + ASSET_VERSION,
      l3: 'assets/scenes/today-25d/l3-frame-night.webp?v=' + ASSET_VERSION
    }
  };

  /* 7 大展示/工作台界面开启全窗口画卷；所有正课、做题、补习及专注态一律退回 calm 纯净护眼 */
  var FULL_SCENE_PAGES = {
    today: 'today',
    courses: 'courses',
    records: 'records',
    mastery: 'mastery',
    starMap: 'mastery',
    extracurricular: 'extracurricular',
    chineseWorkbench: 'chinese',
    'chinese-workbench': 'chinese',
    settings: 'settings'
  };

  var SCENE_ORDER = ['today', 'courses', 'records', 'mastery', 'extracurricular', 'chinese', 'settings'];

  var SCENE_FILES = {
    today: { day: 'today-day.webp', night: 'today-night.webp' },
    courses: { day: 'courses-day.webp', night: 'courses-night.webp' },
    records: { day: 'records-day.webp', night: 'records-night.webp' },
    mastery: { day: 'starmap-night.webp', night: 'starmap-night.webp' },
    extracurricular: { day: 'extracurricular-day.webp', night: 'extracurricular-night.webp' },
    chinese: { day: 'chinese-day.webp', night: 'chinese-night.webp' },
    settings: { day: 'settings-day.webp', night: 'settings-night.webp' }
  };

  var backdropEl = null;
  var layerA = null;
  var layerB = null;
  var today25dEl = null;
  var today25dStacks = null;
  var today25dNodes = null;
  var today25dReady = { day: false, night: false };
  var today25dBound = { day: false, night: false };
  var today25dVariant = '';
  var today25dSeq = 0;
  var today25dFadeTimer = null;
  var fxEls = {};
  var bambooEl = null;
  var activeLayerIdx = 0; // 0 -> layerA, 1 -> layerB
  var currentUrl = '';
  var currentScene = '';
  var currentMode = 'calm';
  var currentVariant = 'day';
  var currentClarity = 'balanced';
  var currentSunPhase = 'morning';
  var currentTodayPct = -1;
  var parallaxBound = false;
  var parallaxRaf = 0;
  var pTargetX = 0;
  var pTargetY = 0;
  var pCurX = 0;
  var pCurY = 0;
  var pScrollOffset = 0;
  var sunTimer = null;
  var loadGuard = (global.AsyncUtils && typeof AsyncUtils.createSeqGuard === 'function')
    ? AsyncUtils.createSeqGuard()
    : (function () {
      var s = 0;
      return { next: function () { return ++s; }, isCurrent: function (t) { return t === s; } };
    })();
  var preloadDoneVariants = {};
  var decodedUrls = Object.create(null);
  var failedUrls = Object.create(null);
  var inflightDecodes = Object.create(null);
  var preloadTimer = null;
  var preloadIdleId = null;
  var preloadScheduledVariant = '';
  var visBound = false;

  function decodeImageUrl(u) {
    if (!u || typeof global.Image !== 'function') return Promise.resolve(false);
    if (decodedUrls[u]) return Promise.resolve(true);
    if (inflightDecodes[u]) return inflightDecodes[u];
    var p = new Promise(function (resolve) {
      var img;
      try {
        img = new global.Image();
        img.decoding = 'async';
      } catch (e) {
        failedUrls[u] = true;
        resolve(false);
        return;
      }
      var started = false;
      var settled = false;
      function finish(ok) {
        if (settled) return;
        settled = true;
        img.onload = null;
        img.onerror = null;
        delete inflightDecodes[u];
        if (ok) {
          decodedUrls[u] = true;
          delete failedUrls[u];
        } else {
          failedUrls[u] = true;
        }
        resolve(!!ok);
      }
      function startDecode() {
        if (started || settled) return;
        started = true;
        img.onload = null;
        if (typeof img.decode === 'function') {
          try {
            Promise.resolve(img.decode()).then(function () { finish(true); }, function () { finish(false); });
            return;
          } catch (e) {}
        }
        finish(true);
      }
      img.onload = startDecode;
      img.onerror = function () { finish(false); };
      img.src = u;
      if (img.complete) startDecode();
    });
    inflightDecodes[u] = p;
    return p;
  }

  function doc() { return global.document; }

  function mkDiv(cls, attrs) {
    var d = doc();
    if (!d || typeof d.createElement !== 'function') return null;
    var el = d.createElement('div');
    if (cls) el.className = cls;
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] != null) el.setAttribute(k, String(attrs[k]));
      });
    }
    return el;
  }

  function svgEl(tag, attrs, children) {
    var d = doc();
    if (!d) return null;
    var el = typeof d.createElementNS === 'function'
      ? d.createElementNS(SVG_NS, tag)
      : d.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] != null) el.setAttribute(k, String(attrs[k]));
      });
    }
    if (Array.isArray(children)) {
      for (var i = 0; i < children.length; i++) {
        if (children[i]) el.appendChild(children[i]);
      }
    }
    return el;
  }

  function sceneAssetUrl(scene, variant) {
    var entry = SCENE_FILES[scene];
    if (!entry) return '';
    var file = variant === 'night' ? entry.night : entry.day;
    return file ? ('assets/scenes/' + file + '?v=' + ASSET_VERSION) : '';
  }

  function isArtworkEnabled() {
    if (global.Store && typeof Store.get === 'function') {
      var S = Store.get();
      if (S && S.ui && S.ui.sceneArtwork === false) return false;
    }
    return true;
  }

  function resolveClarity() {
    if (global.Store && typeof Store.get === 'function') {
      var S = Store.get();
      var v = S && S.ui && S.ui.sceneClarity;
      if (v && VALID_CLARITY[v]) return v;
    }
    return 'balanced';
  }

  function resolveModeAndScene(page) {
    var p = String(page || '').trim();
    /* 专注模式激活时全链路强制 calm 纯净护眼，避免连课或切页间闪出装饰画 */
    if (global.FocusMode && typeof FocusMode.isActive === 'function' && FocusMode.isActive()) {
      return { mode: 'calm', scene: '' };
    }
    var mapped = FULL_SCENE_PAGES[p];
    if (mapped) {
      return { mode: 'full', scene: mapped };
    }
    return { mode: 'calm', scene: '' };
  }

  /* ---------------- 精密矢量齿轮路径生成（设置页机械工坊） ---------------- */
  function buildGearPath(cx, cy, teeth, outerR, rootR) {
    var pts = [];
    var step = (Math.PI * 2) / teeth;
    for (var i = 0; i < teeth; i++) {
      var a0 = i * step;
      var a1 = a0 + step * 0.16;
      var a2 = a0 + step * 0.30;
      var a3 = a0 + step * 0.54;
      var a4 = a0 + step * 0.68;
      pts.push([cx + rootR * Math.cos(a0), cy + rootR * Math.sin(a0)]);
      pts.push([cx + rootR * Math.cos(a1), cy + rootR * Math.sin(a1)]);
      pts.push([cx + outerR * Math.cos(a2), cy + outerR * Math.sin(a2)]);
      pts.push([cx + outerR * Math.cos(a3), cy + outerR * Math.sin(a3)]);
      pts.push([cx + rootR * Math.cos(a4), cy + rootR * Math.sin(a4)]);
    }
    var parts = [];
    for (var j = 0; j < pts.length; j++) {
      parts.push((j === 0 ? 'M' : 'L') + pts[j][0].toFixed(1) + ' ' + pts[j][1].toFixed(1));
    }
    parts.push('Z');
    return parts.join(' ');
  }

  function buildGearGroup(cls, cx, cy, teeth, outerR, rootR, spokes, phaseDeg) {
    var innerR = rootR * 0.72;
    var hubR = rootR * 0.28;
    var children = [
      svgEl('path', {
        d: buildGearPath(0, 0, teeth, outerR, rootR),
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '1.6',
        'stroke-linejoin': 'round'
      }),
      svgEl('circle', {
        cx: 0, cy: 0, r: innerR.toFixed(1),
        fill: 'none', stroke: 'currentColor', 'stroke-width': '1.2', opacity: '0.78'
      }),
      svgEl('circle', {
        cx: 0, cy: 0, r: hubR.toFixed(1),
        fill: 'none', stroke: 'currentColor', 'stroke-width': '1.4'
      }),
      svgEl('circle', {
        cx: 0, cy: 0, r: (hubR * 0.36).toFixed(1),
        fill: 'currentColor', opacity: '0.65'
      })
    ];
    for (var s = 0; s < spokes; s++) {
      var ang = (s / spokes) * Math.PI * 2;
      children.push(svgEl('line', {
        x1: (hubR * Math.cos(ang)).toFixed(1),
        y1: (hubR * Math.sin(ang)).toFixed(1),
        x2: (innerR * Math.cos(ang)).toFixed(1),
        y2: (innerR * Math.sin(ang)).toFixed(1),
        stroke: 'currentColor',
        'stroke-width': '1.35',
        opacity: '0.7'
      }));
    }
    var spinNode = svgEl('g', { 'class': cls }, children);
    var holder = svgEl('g', {
      transform: 'translate(' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ')' + (phaseDeg ? (' rotate(' + phaseDeg.toFixed(1) + ')') : '')
    }, [spinNode]);
    return holder;
  }

  /* ---------------- 6 景轻量化活画微动效 DOM 构造 ---------------- */
  function buildToday25dStack(variant) {
    var stack = mkDiv('t25-stack t25-stack-' + variant, { 'data-stack': variant });

    var l0 = mkDiv('t25-plane t25-l0');
    var l0Img = mkDiv('t25-art t25-art-l0');
    l0.appendChild(l0Img);

    var l1 = mkDiv('t25-plane t25-l1');
    var l1Img = mkDiv('t25-art t25-art-l1');
    l1.appendChild(l1Img);

    var l2Left = mkDiv('t25-plane t25-l2-left');
    var l2LeftSway = mkDiv('t25-sway t25-sway-left');
    var l2LeftImg = mkDiv('t25-art t25-art-l2-left');
    l2LeftSway.appendChild(l2LeftImg);
    l2Left.appendChild(l2LeftSway);

    var l2Right = mkDiv('t25-plane t25-l2-right');
    var l2RightSway = mkDiv('t25-sway t25-sway-right');
    var l2RightImg = mkDiv('t25-art t25-art-l2-right');
    l2RightSway.appendChild(l2RightImg);
    l2Right.appendChild(l2RightSway);

    var l3 = mkDiv('t25-plane t25-l3');
    var l3Img = mkDiv('t25-art t25-art-l3');
    l3.appendChild(l3Img);

    stack.appendChild(l0);
    stack.appendChild(l1);
    stack.appendChild(l2Left);
    stack.appendChild(l2Right);
    stack.appendChild(l3);

    return {
      root: stack,
      nodes: {
        l0: l0Img,
        l1: l1Img,
        l2Left: l2LeftImg,
        l2Right: l2RightImg,
        l3: l3Img
      }
    };
  }

  function buildToday25dStage() {
    var stage = mkDiv('scene-today-25d', { id: 'sceneToday25d', 'aria-hidden': 'true' });
    var dayPack = buildToday25dStack('day');
    var nightPack = buildToday25dStack('night');
    stage.appendChild(dayPack.root);
    stage.appendChild(nightPack.root);

    today25dStacks = { day: dayPack.root, night: nightPack.root };
    today25dNodes = { day: dayPack.nodes, night: nightPack.nodes };
    return stage;
  }

  function bindToday25dStackUrls(variant) {
    var v = variant === 'night' ? 'night' : 'day';
    if (today25dBound[v] || !today25dNodes || !today25dNodes[v]) return;
    today25dBound[v] = true;
    var set = TODAY_25D_LAYERS[v];
    var nodes = today25dNodes[v];
    var keys = ['l0', 'l1', 'l2Left', 'l2Right', 'l3'];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (nodes[k] && nodes[k].style) {
        nodes[k].style.backgroundImage = 'url("' + set[k] + '")';
      }
    }
  }

  function decodeToday25dVariant(variant, staggerMs, onReady) {
    var v = variant === 'night' ? 'night' : 'day';
    if (today25dReady[v] || typeof global.Image !== 'function') {
      today25dReady[v] = true;
      bindToday25dStackUrls(v);
      if (typeof onReady === 'function') onReady();
      return;
    }
    var set = TODAY_25D_LAYERS[v];
    var urls = [set.l0, set.l1, set.l2Left, set.l2Right, set.l3];
    var remaining = urls.length;
    var finished = false;
    function oneDone() {
      remaining -= 1;
      if (remaining <= 0 && !finished) {
        finished = true;
        today25dReady[v] = true;
        bindToday25dStackUrls(v);
        if (typeof onReady === 'function') onReady();
      }
    }
    function decodeOne(u) {
      if (decodedUrls[u]) { oneDone(); return; }
      decodeImageUrl(u).then(oneDone, oneDone);
    }
    if (staggerMs && typeof global.setTimeout === 'function') {
      for (var i = 0; i < urls.length; i++) {
        (function (u, delay) {
          global.setTimeout(function () { decodeOne(u); }, delay);
        })(urls[i], i * staggerMs);
      }
    } else {
      for (var j = 0; j < urls.length; j++) decodeOne(urls[j]);
    }
  }

  function commitToday25dStack(variant, immediate) {
    if (!today25dEl || !today25dStacks) return;
    var v = variant === 'night' ? 'night' : 'day';
    var other = v === 'night' ? 'day' : 'night';
    var nextStack = today25dStacks[v];
    var prevStack = today25dStacks[other];
    bindToday25dStackUrls(v);
    today25dEl.setAttribute('data-variant', v);
    if (today25dFadeTimer && typeof global.clearTimeout === 'function') {
      global.clearTimeout(today25dFadeTimer);
      today25dFadeTimer = null;
    }
    if (immediate || !today25dVariant || today25dVariant === v) {
      if (nextStack && nextStack.classList) {
        nextStack.classList.remove('is-prev');
        nextStack.classList.add('is-active');
      }
      if (prevStack && prevStack.classList) {
        prevStack.classList.remove('is-active');
        prevStack.classList.remove('is-prev');
      }
      today25dVariant = v;
      return;
    }
    /* 新栈在顶层淡入，旧栈作为底托保持 100% 不透明，彻底杜绝任何闪烁与露底 */
    if (prevStack && prevStack.classList) {
      prevStack.classList.remove('is-active');
      prevStack.classList.add('is-prev');
    }
    if (nextStack && nextStack.classList) {
      nextStack.classList.remove('is-prev');
      nextStack.classList.add('is-active');
    }
    today25dVariant = v;
    if (typeof global.setTimeout === 'function') {
      today25dFadeTimer = global.setTimeout(function () {
        today25dFadeTimer = null;
        if (prevStack && prevStack.classList && today25dVariant === v) {
          prevStack.classList.remove('is-prev');
        }
      }, 340);
    }
  }

  function applyToday25dVariant(variant, immediate) {
    if (!today25dEl || !today25dStacks) return;
    var v = variant === 'night' ? 'night' : 'day';
    if (today25dVariant === v && today25dBound[v]) return;
    var mySeq = ++today25dSeq;
    /* 首次挂载或目标栈已预解码完毕：同帧原子切换，零卡顿零闪动 */
    if (!today25dVariant || immediate || today25dReady[v] || typeof global.Image !== 'function') {
      commitToday25dStack(v, !today25dVariant || !!immediate);
      return;
    }
    /* 若在空闲预解码完成前触发切换：先保留旧栈不动，等 5 层全部解码就绪后一次性原子切入 */
    decodeToday25dVariant(v, 0, function () {
      if (mySeq !== today25dSeq) return;
      commitToday25dStack(v, false);
    });
  }

  function computeFuzhouAtmosphere(dateInput) {
    var times = (global.FuzhouSun && typeof FuzhouSun.getTimes === 'function')
      ? FuzhouSun.getTimes(dateInput)
      : null;
    var now = dateInput && typeof dateInput.getHours === 'function' ? dateInput : new Date();
    var localMin = times && typeof times.localMinutes === 'number'
      ? times.localMinutes
      : (now.getHours() * 60 + now.getMinutes());
    var sunrise = times && typeof times.sunriseMinutes === 'number' ? times.sunriseMinutes : 385;
    var noon = times && typeof times.solarNoonMinutes === 'number' ? times.solarNoonMinutes : 725;
    var sunset = times && typeof times.sunsetMinutes === 'number' ? times.sunsetMinutes : 1065;

    var phase = 'morning';
    var title = '晨光清朗';
    var poetic = '晨光初透竹窗，闽山清朗';
    if (localMin >= sunrise - 40 && localMin < sunrise + 60) {
      phase = 'dawn';
      title = '破晓微曦';
      poetic = '晓雾初开，一窗微光映闽山';
    } else if (localMin >= sunrise + 60 && localMin < noon - 75) {
      phase = 'morning';
      title = '晨光清朗';
      poetic = '竹影斜铺案头，最宜静心启笔';
    } else if (localMin >= noon - 75 && localMin < noon + 120) {
      phase = 'noon';
      title = '正午通透';
      poetic = '天光高朗，远峰烟岚渐收';
    } else if (localMin >= noon + 120 && localMin < sunset - 65) {
      phase = 'afternoon';
      title = '午后暖阳';
      poetic = '日影西斜，茉莉微风入书斋';
    } else if (localMin >= sunset - 65 && localMin < sunset + 35) {
      phase = 'dusk';
      title = '暮色熔金';
      poetic = '斜阳染透雕窗，稳步收束今日';
    } else {
      phase = 'night';
      title = '深夜星灯';
      poetic = '星河落窗外，案头暖灯守夜';
    }

    var hr = Math.floor(((localMin % 1440) + 1440) % 1440 / 60);
    var shichenList = ['子时', '丑时', '寅时', '卯时', '辰时', '巳时', '午时', '未时', '申时', '酉时', '戌时', '亥时'];
    var shichen = shichenList[Math.floor(((hr + 1) % 24) / 2)] || '辰时';

    return {
      phase: phase,
      title: title,
      poetic: poetic,
      shichen: shichen,
      city: (times && times.city) || '福建福州',
      sunriseStr: (times && times.sunriseStr) || '',
      sunsetStr: (times && times.sunsetStr) || '',
      isNight: times ? !!times.isNight : (phase === 'night')
    };
  }

  function syncFuzhouPhase() {
    if (!backdropEl) return;
    var info = computeFuzhouAtmosphere();
    var effectivePhase = currentVariant === 'night' ? 'night' : (info.phase === 'night' ? 'morning' : info.phase);
    currentSunPhase = effectivePhase;
    backdropEl.setAttribute('data-sun-phase', effectivePhase);
  }

  function isMotionReduced() {
    try {
      return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) {
      return false;
    }
  }

  function isToday25dInteractive() {
    var d = doc();
    if (!d || !d.body || !today25dEl) return false;
    if (d.hidden || (d.body.classList && d.body.classList.contains('scene-paused'))) return false;
    if (currentMode !== 'full' || currentScene !== 'today' || !isArtworkEnabled()) return false;
    if (isMotionReduced()) return false;
    return true;
  }

  function writeParallaxVars(x, y) {
    if (!today25dEl || !today25dEl.style || typeof today25dEl.style.setProperty !== 'function') return;
    today25dEl.style.setProperty('--t25-px', x.toFixed(4));
    today25dEl.style.setProperty('--t25-py', y.toFixed(4));
  }

  function stepParallax() {
    parallaxRaf = 0;
    if (!isToday25dInteractive()) {
      pCurX = 0;
      pCurY = 0;
      pTargetX = 0;
      pTargetY = 0;
      writeParallaxVars(0, 0);
      return;
    }
    var tx = pTargetX;
    var ty = Math.max(-1, Math.min(1, pTargetY + pScrollOffset));
    pCurX += (tx - pCurX) * 0.085;
    pCurY += (ty - pCurY) * 0.085;
    writeParallaxVars(pCurX, pCurY);
    if (Math.abs(tx - pCurX) > 0.0025 || Math.abs(ty - pCurY) > 0.0025) {
      if (typeof global.requestAnimationFrame === 'function') {
        parallaxRaf = global.requestAnimationFrame(stepParallax);
      }
    }
  }

  function kickParallax() {
    if (parallaxRaf || !isToday25dInteractive()) return;
    if (typeof global.requestAnimationFrame === 'function') {
      parallaxRaf = global.requestAnimationFrame(stepParallax);
    }
  }

  function onPointerMove25d(e) {
    if (!isToday25dInteractive() || !e) return;
    if (e.pointerType === 'touch') return;
    var vw = global.innerWidth || 1280;
    var vh = global.innerHeight || 800;
    pTargetX = Math.max(-1, Math.min(1, ((e.clientX || 0) / vw - 0.5) * 2));
    pTargetY = Math.max(-1, Math.min(1, ((e.clientY || 0) / vh - 0.5) * 2));
    kickParallax();
  }

  function onPointerLeave25d() {
    pTargetX = 0;
    pTargetY = 0;
    kickParallax();
  }

  function onScroll25d() {
    if (!isToday25dInteractive()) return;
    var sy = global.scrollY || global.pageYOffset || 0;
    pScrollOffset = Math.max(-0.55, Math.min(0.55, -(sy / 900) * 0.55));
    kickParallax();
  }

  function bindParallaxEvents() {
    if (parallaxBound || !global.addEventListener) return;
    parallaxBound = true;
    global.addEventListener('pointermove', onPointerMove25d, { passive: true });
    global.addEventListener('scroll', onScroll25d, { passive: true });
    var d = doc();
    if (d && d.documentElement && typeof d.documentElement.addEventListener === 'function') {
      d.documentElement.addEventListener('pointerleave', onPointerLeave25d, { passive: true });
    }
  }

  function setTodayProgress(pct) {
    var clamped = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
    currentTodayPct = clamped;
    if (!backdropEl) return;
    var stage = clamped >= 100 ? 'bloom' : (clamped > 0 ? 'mid' : 'start');
    backdropEl.setAttribute('data-today-stage', stage);
    if (backdropEl.style && typeof backdropEl.style.setProperty === 'function') {
      backdropEl.style.setProperty('--today-pct', String(clamped));
    }
  }

  function buildTodayFx() {
    var wrap = mkDiv('scene-fx', { 'data-fx': 'today' });
    wrap.appendChild(mkDiv('scene-today-glow'));
    wrap.appendChild(mkDiv('scene-today-celestial'));
    var shadowWrap = mkDiv('scene-bamboo-shadow');
    wrap.appendChild(shadowWrap);
    return wrap;
  }

  function buildCoursesFx() {
    var wrap = mkDiv('scene-fx', { 'data-fx': 'courses' });
    wrap.appendChild(mkDiv('scene-courses-beam'));
    return wrap;
  }

  function buildRecordsFx() {
    var wrap = mkDiv('scene-fx', { 'data-fx': 'records' });
    wrap.appendChild(mkDiv('scene-records-beam'));
    return wrap;
  }

  function buildMasteryFx() {
    var wrap = mkDiv('scene-fx', { 'data-fx': 'mastery' });
    var ticks = [];
    for (var i = 0; i < 36; i++) {
      var ang = (i / 36) * Math.PI * 2;
      var major = (i % 3 === 0);
      var r1 = major ? 216 : 222;
      var r2 = 230;
      ticks.push(svgEl('line', {
        x1: (250 + r1 * Math.cos(ang)).toFixed(1),
        y1: (250 + r1 * Math.sin(ang)).toFixed(1),
        x2: (250 + r2 * Math.cos(ang)).toFixed(1),
        y2: (250 + r2 * Math.sin(ang)).toFixed(1),
        stroke: 'currentColor',
        'stroke-width': major ? '1.3' : '0.8',
        opacity: major ? '0.68' : '0.38'
      }));
    }
    var ringSvg = svgEl('svg', {
      'class': 'scene-zodiac-ring',
      viewBox: '0 0 500 500',
      fill: 'none',
      'aria-hidden': 'true'
    }, [
      svgEl('circle', { cx: 250, cy: 250, r: 230, stroke: 'currentColor', 'stroke-width': '1', opacity: '0.52' }),
      svgEl('circle', { cx: 250, cy: 250, r: 214, stroke: 'currentColor', 'stroke-width': '0.8', 'stroke-dasharray': '3 7', opacity: '0.45' }),
      svgEl('circle', { cx: 250, cy: 250, r: 168, stroke: 'currentColor', 'stroke-width': '0.75', opacity: '0.32' }),
      svgEl('g', null, ticks)
    ]);
    if (ringSvg) wrap.appendChild(ringSvg);

    /* 边缘 6 颗细星错拍微呼吸（避开中心内容区，仅落于四角边缘） */
    var starCoords = [
      { left: '8%', top: '14%', d: '0s', t: '5.4s' },
      { left: '91%', top: '12%', d: '1.2s', t: '6.2s' },
      { left: '94%', top: '34%', d: '2.6s', t: '4.8s' },
      { left: '6%', top: '76%', d: '0.8s', t: '5.8s' },
      { left: '89%', top: '82%', d: '2.1s', t: '6.6s' },
      { left: '16%', top: '88%', d: '3.3s', t: '5.1s' }
    ];
    for (var s = 0; s < starCoords.length; s++) {
      var st = mkDiv('scene-star-twinkle');
      if (st && st.style) {
        st.style.left = starCoords[s].left;
        st.style.top = starCoords[s].top;
        if (typeof st.style.setProperty === 'function') {
          st.style.setProperty('--d', starCoords[s].d);
          st.style.setProperty('--t', starCoords[s].t);
        }
      }
      wrap.appendChild(st);
    }
    return wrap;
  }

  function buildExtracurricularFx() {
    var wrap = mkDiv('scene-fx', { 'data-fx': 'extracurricular' });
    wrap.appendChild(mkDiv('scene-lighthouse-beam'));
    wrap.appendChild(mkDiv('scene-mist-drift'));
    return wrap;
  }

  function buildChineseFx() {
    var wrap = mkDiv('scene-fx', { 'data-fx': 'chinese' });
    wrap.appendChild(mkDiv('scene-chinese-glow'));
    var incenseWrap = mkDiv('scene-chinese-incense');
    var incenseSvg = svgEl('svg', {
      viewBox: '0 0 180 260',
      fill: 'none',
      'aria-hidden': 'true'
    }, [
      svgEl('path', {
        d: 'M116 248 C102 214 128 186 108 150 C88 114 122 86 98 46 C86 26 94 14 102 6',
        stroke: 'currentColor',
        'stroke-width': '1.8',
        'stroke-linecap': 'round',
        opacity: '0.52'
      }),
      svgEl('path', {
        d: 'M132 246 C122 218 140 194 126 164 C112 136 134 112 118 82',
        stroke: 'currentColor',
        'stroke-width': '1.1',
        'stroke-linecap': 'round',
        opacity: '0.32'
      })
    ]);
    if (incenseSvg) incenseWrap.appendChild(incenseSvg);
    wrap.appendChild(incenseWrap);
    return wrap;
  }

  function buildSettingsFx() {
    var wrap = mkDiv('scene-fx', { 'data-fx': 'settings' });
    var cluster = mkDiv('scene-gears-cluster');
    /* 大齿轮 20 齿（pitchR = 80）与小齿轮 8 齿（pitchR = 32），齿比 2.5 = 60s : 24s；
       中心距 d = 80 + 32 = 112，放于 (212, 224) 与 (124, 155) 精确啮合 */
    var dialTicks = [];
    for (var i = 0; i < 60; i++) {
      var ang = (i / 60) * Math.PI * 2;
      var major = (i % 5 === 0);
      var r1 = major ? 124 : 129;
      var r2 = 136;
      dialTicks.push(svgEl('line', {
        x1: (r1 * Math.cos(ang)).toFixed(1),
        y1: (r1 * Math.sin(ang)).toFixed(1),
        x2: (r2 * Math.cos(ang)).toFixed(1),
        y2: (r2 * Math.sin(ang)).toFixed(1),
        stroke: 'currentColor',
        'stroke-width': major ? '1.3' : '0.8',
        opacity: major ? '0.62' : '0.34'
      }));
    }
    var dialGroup = svgEl('g', { transform: 'translate(212 224)' }, [
      svgEl('g', { 'class': 'scene-gear-ring' }, [
        svgEl('circle', { cx: 0, cy: 0, r: 136, stroke: 'currentColor', 'stroke-width': '0.9', opacity: '0.42' }),
        svgEl('circle', { cx: 0, cy: 0, r: 122, stroke: 'currentColor', 'stroke-width': '0.7', 'stroke-dasharray': '2 6', opacity: '0.35' })
      ].concat(dialTicks))
    ]);

    var largeGear = buildGearGroup('scene-gear-lg', 212, 224, 20, 86, 74, 5, 0);
    var smallGear = buildGearGroup('scene-gear-sm', 124, 155, 8, 38, 26, 4, 22.5);

    var svg = svgEl('svg', {
      viewBox: '0 0 360 360',
      fill: 'none',
      'aria-hidden': 'true'
    }, [dialGroup, largeGear, smallGear]);
    if (svg) cluster.appendChild(svg);
    wrap.appendChild(cluster);
    return wrap;
  }

  /* ---------------- 正课/语文宽屏极远角落静止淡墨绿竹 SVG ---------------- */
  function buildBambooAccent() {
    var wrap = mkDiv('lesson-bamboo-accent', { id: 'lessonBambooAccent', 'aria-hidden': 'true' });
    var svg = svgEl('svg', {
      'class': 'lesson-bamboo-svg',
      viewBox: '0 0 260 420',
      fill: 'none',
      'aria-hidden': 'true'
    }, [
      /* 主竿（右下极远空白角斜出，分段竹节，完全静止零晃动） */
      svgEl('path', {
        d: 'M242 418 Q228 352 214 294',
        stroke: 'currentColor', 'stroke-width': '3.4', 'stroke-linecap': 'round'
      }),
      svgEl('path', {
        d: 'M213 288 Q199 224 188 164',
        stroke: 'currentColor', 'stroke-width': '2.8', 'stroke-linecap': 'round'
      }),
      svgEl('path', {
        d: 'M187 158 Q178 104 174 52',
        stroke: 'currentColor', 'stroke-width': '2.1', 'stroke-linecap': 'round', opacity: '0.88'
      }),
      /* 竹节横笔 */
      svgEl('path', { d: 'M207 291 Q214 289 221 293', stroke: 'currentColor', 'stroke-width': '2.2', 'stroke-linecap': 'round' }),
      svgEl('path', { d: 'M181 161 Q188 159 195 162', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round' }),
      /* 次细竿（偏右更淡） */
      svgEl('path', {
        d: 'M256 418 Q248 336 244 252 Q242 198 246 144',
        stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', opacity: '0.52'
      }),
      /* 细枝与撇捺水墨竹叶 */
      svgEl('path', { d: 'M212 288 Q174 266 138 258', stroke: 'currentColor', 'stroke-width': '1.3', 'stroke-linecap': 'round', opacity: '0.78' }),
      svgEl('path', { d: 'M187 162 Q144 146 102 146', stroke: 'currentColor', 'stroke-width': '1.2', 'stroke-linecap': 'round', opacity: '0.76' }),
      svgEl('path', { d: 'M176 92 Q148 76 122 68', stroke: 'currentColor', 'stroke-width': '1.1', 'stroke-linecap': 'round', opacity: '0.68' }),
      /* 下枝竹叶（轻盈尖锋） */
      svgEl('path', { d: 'M162 266 C132 252 100 258 76 276 C106 272 136 270 162 266 Z', fill: 'currentColor', opacity: '0.82' }),
      svgEl('path', { d: 'M148 262 C122 278 102 302 90 328 C114 306 134 284 148 262 Z', fill: 'currentColor', opacity: '0.68' }),
      svgEl('path', { d: 'M182 276 C160 296 148 320 144 344 C162 322 174 298 182 276 Z', fill: 'currentColor', opacity: '0.56' }),
      /* 中枝竹叶 */
      svgEl('path', { d: 'M142 150 C106 134 72 142 46 164 C78 158 112 156 142 150 Z', fill: 'currentColor', opacity: '0.85' }),
      svgEl('path', { d: 'M126 148 C96 164 74 188 60 214 C86 192 108 170 126 148 Z', fill: 'currentColor', opacity: '0.72' }),
      svgEl('path', { d: 'M158 154 C136 178 122 204 116 232 C136 206 148 180 158 154 Z', fill: 'currentColor', opacity: '0.58' }),
      /* 上梢嫩叶 */
      svgEl('path', { d: 'M154 80 C126 62 96 64 74 82 C102 78 130 80 154 80 Z', fill: 'currentColor', opacity: '0.72' }),
      svgEl('path', { d: 'M144 78 C118 92 98 112 86 134 C108 116 128 96 144 78 Z', fill: 'currentColor', opacity: '0.60' }),
      svgEl('path', { d: 'M176 58 C188 34 206 18 226 10 C206 28 190 44 176 58 Z', fill: 'currentColor', opacity: '0.54' })
    ]);
    if (svg) wrap.appendChild(svg);
    return wrap;
  }

  function ensureMounted() {
    var d = doc();
    if (!d || !d.body) return false;
    if (!backdropEl || !backdropEl.parentNode) {
      backdropEl = mkDiv('scene-backdrop', { id: 'sceneBackdrop', 'aria-hidden': 'true' });
      layerA = mkDiv('scene-layer scene-layer-a');
      layerB = mkDiv('scene-layer scene-layer-b');
      today25dEl = buildToday25dStage();
      var wash = mkDiv('scene-wash');
      backdropEl.appendChild(layerA);
      backdropEl.appendChild(layerB);
      backdropEl.appendChild(today25dEl);
      backdropEl.appendChild(wash);

      fxEls = {
        today: buildTodayFx(),
        courses: buildCoursesFx(),
        records: buildRecordsFx(),
        mastery: buildMasteryFx(),
        extracurricular: buildExtracurricularFx(),
        chinese: buildChineseFx(),
        settings: buildSettingsFx()
      };
      for (var i = 0; i < SCENE_ORDER.length; i++) {
        var key = SCENE_ORDER[i];
        if (fxEls[key]) backdropEl.appendChild(fxEls[key]);
      }

      if (d.body.firstChild) d.body.insertBefore(backdropEl, d.body.firstChild);
      else d.body.appendChild(backdropEl);
    }

    if (!bambooEl || !bambooEl.parentNode) {
      bambooEl = buildBambooAccent();
      if (backdropEl.nextSibling) d.body.insertBefore(bambooEl, backdropEl.nextSibling);
      else d.body.appendChild(bambooEl);
    }

    if (!visBound && typeof d.addEventListener === 'function') {
      visBound = true;
      d.addEventListener('visibilitychange', syncVisibilityPause);
    }
    bindParallaxEvents();
    if (!sunTimer && typeof global.setInterval === 'function') {
      sunTimer = global.setInterval(syncFuzhouPhase, 300000);
    }
    syncVisibilityPause();
    return true;
  }

  function syncVisibilityPause() {
    var d = doc();
    if (!d || !d.body || !d.body.classList) return;
    d.body.classList.toggle('scene-paused', !!d.hidden);
  }

  function commitLayerImage(url) {
    if (!layerA || !layerB) return;
    var nextIdx = activeLayerIdx === 0 ? 1 : 0;
    var nextEl = nextIdx === 0 ? layerA : layerB;
    var prevEl = activeLayerIdx === 0 ? layerA : layerB;
    if (nextEl && nextEl.style) {
      nextEl.style.backgroundImage = url ? ('url("' + url + '")') : '';
    }
    if (nextEl && nextEl.classList) nextEl.classList.add('is-active');
    if (prevEl && prevEl.classList) prevEl.classList.remove('is-active');
    activeLayerIdx = nextIdx;
    currentUrl = url;
  }

  function applyBackgroundUrl(url, immediate) {
    if (!url || url === currentUrl) return;
    var seq = loadGuard.next();
    /* 首次挂载、已完成后台预解码、显式立即切换或无 Image 构造器的 Node VM 环境：同帧同步写入，零等待零解码卡顿 */
    if (!currentUrl || immediate || decodedUrls[url] || typeof global.Image !== 'function') {
      commitLayerImage(url);
      return;
    }
    decodeImageUrl(url).then(function () {
      if (!loadGuard.isCurrent(seq)) return;
      commitLayerImage(url);
    }, function () {
      if (!loadGuard.isCurrent(seq)) return;
      commitLayerImage(url);
    });
  }

  function sync(page, theme, opts) {
    var d = doc();
    if (!d || !d.documentElement || !d.body) return null;
    ensureMounted();

    opts = opts || {};
    var artOn = isArtworkEnabled();
    var clarity = resolveClarity();
    d.documentElement.setAttribute('data-scene-art', artOn ? 'true' : 'false');
    d.documentElement.setAttribute('data-scene-clarity', clarity);

    var resolved = resolveModeAndScene(page);
    var mode = resolved.mode;
    var scene = resolved.scene;
    var effectiveTheme = theme || d.documentElement.getAttribute('data-theme') || 'light';
    var variant = effectiveTheme === 'dark' ? 'night' : 'day';

    currentMode = mode;
    currentScene = scene;
    currentVariant = variant;
    currentClarity = clarity;

    d.body.setAttribute('data-scene-mode', mode);
    d.body.setAttribute('data-scene-page', scene);

    for (var i = 0; i < SCENE_ORDER.length; i++) {
      var key = SCENE_ORDER[i];
      var node = fxEls[key];
      if (node && node.classList) {
        node.classList.toggle('is-active', artOn && mode === 'full' && scene === key);
      }
    }

    if (backdropEl) {
      backdropEl.setAttribute('data-scene', scene);
      backdropEl.setAttribute('data-variant', variant);
    }
    syncFuzhouPhase();
    if (currentTodayPct >= 0) {
      setTodayProgress(currentTodayPct);
    }

    var isToday25d = !!(artOn && mode === 'full' && scene === 'today');
    if (today25dEl && today25dEl.classList) {
      today25dEl.classList.toggle('is-active', isToday25d);
      if (isToday25d) {
        applyToday25dVariant(variant, !!opts.immediate);
      } else {
        pTargetX = 0;
        pTargetY = 0;
        pScrollOffset = 0;
      }
    }

    if (artOn && mode === 'full' && scene) {
      var url = sceneAssetUrl(scene, variant);
      if (isToday25d) {
        /* 2.5D 舞台完全接管今日画卷：仅同步状态 URL 契约，绝不在底层解码/渲染旧静态单图以免切主题卡顿闪屏 */
        currentUrl = url;
      } else {
        applyBackgroundUrl(url, !!opts.immediate);
      }
    }

    return {
      artEnabled: artOn,
      clarity: clarity,
      mode: mode,
      scene: scene,
      variant: variant,
      url: currentUrl
    };
  }

  function preloadVariant(variant) {
    if (!isArtworkEnabled() || typeof global.Image !== 'function') return;
    var v = variant === 'night' ? 'night' : 'day';
    if (preloadDoneVariants[v]) return;
    preloadDoneVariants[v] = true;
    var urls = [];
    for (var i = 0; i < SCENE_ORDER.length; i++) {
      var u = sceneAssetUrl(SCENE_ORDER[i], v);
      if (!u || decodedUrls[u]) continue;
      if (u === currentUrl) { decodedUrls[u] = true; continue; }
      urls.push(u);
    }
    /* 逐张错峰预解码（img.decode），单次完成保护 + URL 去重，防止热缓存双触发指数扩散 */
    function loadAt(idx) {
      if (idx >= urls.length) return;
      var u = urls[idx];
      var advanced = false;
      function advance() {
        if (advanced) return;
        advanced = true;
        if (typeof global.setTimeout === 'function') global.setTimeout(function () { loadAt(idx + 1); }, 60);
        else loadAt(idx + 1);
      }
      decodeImageUrl(u).then(advance, advance);
    }
    loadAt(0);
  }

  function schedulePreload() {
    if (!isArtworkEnabled() || typeof global.Image !== 'function') return;
    var d = doc();
    var v = (d && d.documentElement && d.documentElement.getAttribute('data-theme') === 'dark') ? 'night' : 'day';
    if (preloadDoneVariants[v] || preloadScheduledVariant === v) return;
    if (preloadTimer && typeof global.clearTimeout === 'function') {
      global.clearTimeout(preloadTimer);
      preloadTimer = null;
    }
    if (preloadIdleId != null && typeof global.cancelIdleCallback === 'function') {
      try { global.cancelIdleCallback(preloadIdleId); } catch (e) {}
      preloadIdleId = null;
    }
    preloadScheduledVariant = v;
    var run = function () {
      preloadTimer = null;
      preloadIdleId = null;
      preloadScheduledVariant = '';
      if (d && d.visibilityState === 'hidden') return;
      /* 优先当前主题预解码；对侧主题延迟错峰，减少低内存设备显存争抢 */
      decodeToday25dVariant(v, 40);
      preloadVariant(v);
      var otherVariant = v === 'night' ? 'day' : 'night';
      if (typeof global.setTimeout === 'function') {
        global.setTimeout(function () {
          if (d && d.visibilityState === 'hidden') return;
          decodeToday25dVariant(otherVariant, 75);
        }, 1800);
      } else {
        decodeToday25dVariant(otherVariant, 55);
      }
    };
    if (typeof global.requestIdleCallback === 'function') {
      try {
        preloadIdleId = global.requestIdleCallback(run, { timeout: 2400 });
        return;
      } catch (e) {}
    }
    if (typeof global.setTimeout === 'function') {
      preloadTimer = global.setTimeout(run, 1200);
    }
  }

  function state() {
    return {
      artEnabled: isArtworkEnabled(),
      clarity: currentClarity,
      mode: currentMode,
      scene: currentScene,
      variant: currentVariant,
      sunPhase: currentSunPhase,
      todayPct: currentTodayPct,
      url: currentUrl,
      paused: !!(doc() && doc().body && doc().body.classList && doc().body.classList.contains('scene-paused'))
    };
  }

  global.SceneBackdrop = {
    ASSET_VERSION: ASSET_VERSION,
    FULL_SCENE_PAGES: FULL_SCENE_PAGES,
    SCENE_FILES: SCENE_FILES,
    TODAY_25D_LAYERS: TODAY_25D_LAYERS,
    resolveModeAndScene: resolveModeAndScene,
    sceneAssetUrl: sceneAssetUrl,
    computeFuzhouAtmosphere: computeFuzhouAtmosphere,
    setTodayProgress: setTodayProgress,
    sync: sync,
    schedulePreload: schedulePreload,
    state: state
  };
})(typeof window !== 'undefined' ? window : this);
