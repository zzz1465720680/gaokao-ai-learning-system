/* Resume visible reading and return to personally marked doubts. Never grades work. */
(function (global) {
  'use strict';
  var h = UI.h, active = null, prevCourseSig = '', observer = null, restoreTimer = null, saveTimer = null, idleHandle = 0, lastScrollAt = 0, frame = null, frameIsTimeout = false, restoreCleanup = null, pendingJump = null, moving = false;
  var ANCHOR_TAGS = { H2: 1, H3: 1, H4: 1, P: 1, LI: 1, BLOCKQUOTE: 1, PRE: 1 };
  function cancelDeferredCapture() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    if (idleHandle) {
      if (typeof global.cancelIdleCallback === 'function') {
        try { global.cancelIdleCallback(idleHandle); } catch (e) {}
      }
      idleHandle = 0;
    }
  }
  var blocked = '.study-assist-tools,.study-doubts,.reading-resume-marker,.doubt-pins-layer,.scratchpad-annot-svg,button,input,textarea,select,summary,[hidden],[aria-hidden="true"],.reference-save-state';
  function courseSig(course) {
    if (!course) return '';
    return [course.key || '', course.round || 1, course.stage || '', course.exampleKey || '', course.example || 0].join('|');
  }
  function notifyAnnotLayoutSync() {
    if (global.Scratchpad && typeof Scratchpad.syncAnnotLayout === 'function') {
      try { Scratchpad.syncAnnotLayout(); } catch (e) {}
    }
    if (global.DoubtAnnotator && typeof DoubtAnnotator.scheduleRenderPins === 'function') {
      try { DoubtAnnotator.scheduleRenderPins(); } catch (e) {}
    }
  }
  function button(label, action, primary) { return h('button.btn' + (primary ? '.primary' : ''), { type: 'button', text: label, onclick: action }); }
  function text(node) { return String(node.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 240); }
  function visible(node, stopAt, visCache) {
    if (!node || node.closest(blocked)) return false;
    var chain = [];
    for (var p = node; p && p !== stopAt; p = p.parentElement) {
      if (visCache && visCache.has(p)) {
        if (!visCache.get(p)) {
          for (var i = 0; i < chain.length; i++) visCache.set(chain[i], false);
          return false;
        }
        break;
      }
      if (p.tagName === 'DETAILS' && !p.open) {
        if (visCache) {
          visCache.set(p, false);
          for (var j = 0; j < chain.length; j++) visCache.set(chain[j], false);
        }
        return false;
      }
      if (global.getComputedStyle) {
        var style = getComputedStyle(p);
        if (style.display === 'none' || style.visibility === 'hidden') {
          if (visCache) {
            visCache.set(p, false);
            for (var k = 0; k < chain.length; k++) visCache.set(chain[k], false);
          }
          return false;
        }
      }
      chain.push(p);
    }
    if (visCache) {
      for (var m = 0; m < chain.length; m++) visCache.set(chain[m], true);
    }
    return !!(node.getBoundingClientRect && node.getBoundingClientRect().height);
  }
  function nodes(root) {
    var visCache = typeof global.WeakMap === 'function' ? new global.WeakMap() : null;
    var stopAt = root && root.parentElement ? root.parentElement : null;
    return Array.from(root.querySelectorAll('h2,h3,h4,p,li,blockquote,pre,.formula-box')).filter(function (node) {
      return visible(node, stopAt, visCache) && text(node);
    });
  }
  function topEdge() { var header = document.querySelector('.page-header,.topbar'); return header && header.getBoundingClientRect ? Math.max(12, header.getBoundingClientRect().bottom + 12) : 100; }
  function anchor(root, node, precomputed) {
    if (!node || !node.getBoundingClientRect) return null;
    var value = text(node), tag = node.tagName;
    var list = precomputed || nodes(root);
    var matches = list.filter(function (n) { return n.tagName === tag && text(n) === value; });
    return { text: value, tag: tag, occurrence: Math.max(0, matches.indexOf(node)), offset: node.getBoundingClientRect().top - topEdge(), y: global.scrollY || 0 };
  }
  function captureNow(fromScroll) {
    if (!active || active.restoring || !active.root.isConnected) return;
    var root = active.root;
    var all = root.querySelectorAll('h2,h3,h4,p,li,blockquote,pre,.formula-box');
    var edge = topEdge(), vh = global.innerHeight || 900;
    var visCache = typeof global.WeakMap === 'function' ? new global.WeakMap() : null;
    var stopAt = root.parentElement || null;
    var node = null, nodeIdx = -1, nodeTop = 0, nodeText = '';
    var len = all.length;
    var scanStart = 0;
    /* 长课末尾通过步长 24 的粗跳定位视口起点，避免每次滑到底部从头线性读数百次 getBoundingClientRect */
    if (len > 48) {
      var STRIDE = 24;
      var coarseHit = -1;
      for (var ci = 0; ci < len; ci += STRIDE) {
        var cel = all[ci];
        if (!cel || !cel.getBoundingClientRect) continue;
        var cbox = cel.getBoundingClientRect();
        if (cbox.height > 0 && cbox.bottom > edge + 10) {
          coarseHit = ci;
          break;
        }
      }
      if (coarseHit >= 0) {
        scanStart = Math.max(0, coarseHit - STRIDE + 1);
      } else {
        scanStart = Math.max(0, len - STRIDE);
      }
    }
    for (var i = scanStart; i < len; i++) {
      var el = all[i];
      if (!el.getBoundingClientRect) continue;
      var box = el.getBoundingClientRect();
      if (!(box.height > 0) || box.bottom <= edge + 10 || box.top >= vh) continue;
      if (!visible(el, stopAt, visCache)) continue;
      var txt = text(el);
      if (!txt) continue;
      node = el; nodeIdx = i; nodeTop = box.top; nodeText = txt;
      break;
    }
    /* 若命中的段落位于跨度较大的 <li>/<blockquote> 内部，回查匹配祖先以保持与全量顺序扫描完全一致 */
    if (node && scanStart > 0) {
      var anc = node.parentElement;
      while (anc && anc !== root && anc !== stopAt) {
        var isAnchorEl = !!(ANCHOR_TAGS[anc.tagName] || (anc.classList && anc.classList.contains('formula-box')));
        if (isAnchorEl && anc.getBoundingClientRect) {
          var abox = anc.getBoundingClientRect();
          if (abox.height > 0 && abox.bottom > edge + 10 && abox.top < vh && visible(anc, stopAt, visCache)) {
            var atxt = text(anc);
            if (atxt) {
              var aIdx = Array.prototype.indexOf.call(all, anc);
              if (aIdx >= 0 && aIdx < nodeIdx) {
                node = anc; nodeIdx = aIdx; nodeTop = abox.top; nodeText = atxt;
              }
            }
          }
        }
        anc = anc.parentElement;
      }
    }
    var curScrollY = Math.round(global.scrollY || 0);
    var value;
    if (node) {
      var tag = node.tagName, occ = 0;
      for (var j = 0; j < nodeIdx; j++) {
        var prev = all[j];
        if (prev.tagName === tag && text(prev) === nodeText && visible(prev, stopAt, visCache)) occ += 1;
      }
      value = { text: nodeText, tag: tag, occurrence: occ, offset: Math.round(nodeTop - edge), y: curScrollY };
    } else {
      value = { y: curScrollY, text: '', tag: '', offset: 0 };
    }
    if (fromScroll && active.lastValue &&
        active.lastValue.text === value.text &&
        active.lastValue.tag === value.tag &&
        active.lastValue.occurrence === value.occurrence &&
        Math.abs(value.y - active.lastValue.y) < 32 &&
        Math.abs(value.offset - active.lastValue.offset) < 20) {
      return;
    }
    var signature = JSON.stringify(value);
    if (signature !== active.lastSaved) {
      StudySupport.savePosition(active.course, value);
      active.lastSaved = signature;
      active.lastValue = value;
    }
  }
  function stopRestore() {
    if (observer) observer.disconnect(); observer = null;
    if (restoreTimer) clearTimeout(restoreTimer); restoreTimer = null;
    if (restoreCleanup) { var fn = restoreCleanup; restoreCleanup = null; fn(); }
    if (frame) {
      if (frameIsTimeout) clearTimeout(frame);
      else if (global.cancelAnimationFrame) cancelAnimationFrame(frame);
    }
    frame = null;
    frameIsTimeout = false;
    if (active) active.restoring = false;
  }
  function beforeRender() {
    prevCourseSig = active && active.course ? courseSig(active.course) : '';
    cancelDeferredCapture();
    captureNow(false);
    stopRestore();
    active = null;
  }
  function safeMarkerTarget(node, root) {
    if (!node) return null;
    var cur = node;
    if (typeof cur.closest === 'function') {
      var protectedBox = cur.closest('[data-question-id], .worked-example, .lesson-example');
      if (protectedBox && (!root || (typeof root.contains === 'function' ? root.contains(protectedBox) : true))) {
        cur = protectedBox;
      }
      var headRow = cur.closest('.question-head-row, .lesson-part-head, .lesson-tips-head, .lesson-distinctions-head');
      if (headRow && (!root || (typeof root.contains === 'function' ? root.contains(headRow) : true))) {
        cur = headRow;
      }
    }
    /* 绝不把 <p class="reading-resume-marker"> 插进 ul/ol/table/tr/tbody 内部，避免破坏列表/表格布局与坐标锚点 */
    while (cur && cur.parentNode && cur !== root) {
      var pTag = String(cur.parentNode.tagName || '').toUpperCase();
      if (pTag === 'UL' || pTag === 'OL' || pTag === 'TABLE' || pTag === 'TBODY' || pTag === 'THEAD' || pTag === 'TFOOT' || pTag === 'TR') {
        cur = cur.parentNode;
      } else {
        break;
      }
    }
    if (!cur || cur === root || !cur.parentNode) return null;
    if (root && typeof root.contains === 'function' && !root.contains(cur)) return null;
    return cur;
  }
  function mark(node, root) {
    var old = document.querySelector('.reading-resume-marker'); if (old) old.remove();
    var target = safeMarkerTarget(node, root);
    if (target && target.parentNode) {
      target.parentNode.insertBefore(h('p.reading-resume-marker', { text: '上次读到这里', role: 'status' }), target);
      return true;
    }
    return false;
  }
  function hasPendingImages(root) {
    if (!root || !root.querySelectorAll) return false;
    var imgs = root.querySelectorAll('img');
    for (var i = 0; i < imgs.length; i++) {
      if (imgs[i] && imgs[i].complete === false) return true;
    }
    return false;
  }
  function restore(saved, ask, opts) {
    stopRestore();
    var mine = active, foundOnce = false, asked = false;
    var silent = !!(opts && opts.silent);
    if (!mine || !saved) return;
    mine.restoring = true;
    function openQuestion(node) {
      if (!ask || asked || !global.StudyAssist || !StudyAssist.identity()) return;
      asked = true;
      StudyAssist.open({ key: StudyAssist.identity(), node: mine.root, text: ask.quote, adjacent: ask.context || ask.quote,
        course: mine.course.title, anchorNode: node || mine.root, formula: null }, 'ask', StudySupport.doubtContent(ask).note || StudySupport.doubtPrompts.explain);
    }
    function attempt(final) {
      if (active !== mine || !mine.restoring || !mine.root.isConnected) return;
      var domMutated = false;
      var matches = nodes(mine.root).filter(function (n) { return n.tagName === saved.tag && text(n) === saved.text; });
      var target = matches[saved.occurrence || 0];
      if (!target && saved.text && mine.root.querySelectorAll) {
        var folded = Array.from(mine.root.querySelectorAll('details.lesson-review-fulltext'));
        var opened = false;
        folded.forEach(function (d) {
          if (d && !d.open && String(d.textContent || '').replace(/\s+/g, ' ').indexOf(saved.text) >= 0) {
            d.open = true;
            opened = true;
          }
        });
        if (opened) {
          domMutated = true;
          matches = nodes(mine.root).filter(function (n) { return n.tagName === saved.tag && text(n) === saved.text; });
          target = matches[saved.occurrence || 0];
        }
      }
      var prevScrollY = global.scrollY || 0;
      var scrolled = false;
      if (target) {
        if (!foundOnce) {
          if (!silent && mark(target, mine.root)) domMutated = true;
          foundOnce = true;
        }
        var y = (global.scrollY || 0) + target.getBoundingClientRect().top - topEdge() - (Number(saved.offset) || 0);
        var nextY = Math.max(0, y);
        global.scrollTo(0, nextY);
        if (Math.abs((global.scrollY || 0) - prevScrollY) > 0.5 || Math.abs(nextY - prevScrollY) > 0.5) scrolled = true;
        openQuestion(target);
      } else if (final || !saved.text) {
        var fallbackY = Math.max(0, Number(saved.y) || 0);
        global.scrollTo(0, fallbackY);
        if (Math.abs((global.scrollY || 0) - prevScrollY) > 0.5 || Math.abs(fallbackY - prevScrollY) > 0.5) scrolled = true;
        openQuestion(null);
      }
      if (domMutated || scrolled) notifyAnnotLayoutSync();
      if (final) { stopRestore(); captureNow(); }
    }
    function schedule() {
      if (frame) {
        if (frameIsTimeout) clearTimeout(frame);
        else if (global.cancelAnimationFrame) cancelAnimationFrame(frame);
        frame = null;
      }
      if (global.requestAnimationFrame) {
        frameIsTimeout = false;
        frame = requestAnimationFrame(function () { frame = null; attempt(false); });
      } else {
        frameIsTimeout = true;
        frame = setTimeout(function () { frame = null; frameIsTimeout = false; attempt(false); }, 0);
      }
    }
    /* 首帧绘制前先同步定位并滚动一次，杜绝“先画顶部第 1 帧、下一帧突然下跳近千像素”的闪屏 */
    attempt(false);
    var pendingImgs = hasPendingImages(mine.root);
    if ((foundOnce || !saved.text) && !pendingImgs) {
      stopRestore();
      captureNow();
      return;
    }
    if (!foundOnce && global.MutationObserver) { observer = new MutationObserver(schedule); observer.observe(mine.root, { childList: true, subtree: true }); }
    mine.root.addEventListener('load', schedule, true);
    restoreCleanup = function () {
      if (mine && mine.root && mine.root.removeEventListener) {
        mine.root.removeEventListener('load', schedule, true);
      }
    };
    restoreTimer = setTimeout(function () {
      restoreTimer = null;
      if (restoreCleanup) { var fn = restoreCleanup; restoreCleanup = null; fn(); }
      attempt(true);
    }, 3500);
    if (!foundOnce) schedule();
  }
  function safeLocation(course, doubt) {
    if (course.subject === 'english') {
      return Store.transaction(function () {
        var c = CourseContent.context(course.id), t = c.teaching || (c.teaching = {});
        t.stage = course.id.indexOf('M:') === 0 ? 'material' : ['concepts', 'examples'].indexOf(doubt.stage) >= 0 ? doubt.stage : 'concepts';
        var examples = global.TeachingUI && course.id.indexOf('K:') === 0 ? TeachingUI.examples(course.id.slice(2)) : [];
        t.example = Number.isInteger(doubt.example) && doubt.example >= 0 && doubt.example < examples.length ? doubt.example : 0;
        t.updatedAt = new Date().toISOString(); return { ok: true };
      });
    }
    var api = SubjectLearning.get(course.subject), current = api.context(course.id), patch = { stage: doubt.stage === 'examples' ? 'examples' : 'concepts' };
    if (patch.stage === 'examples') {
      var examples = api.courseExamples(course.id), row = examples.find(function (e) { return e.identity === doubt.exampleKey; });
      if (row) patch.exampleKey = row.identity;
      else if (Number.isInteger(doubt.example) && doubt.example >= 0 && doubt.example < api.examples(course.id).length) patch.example = doubt.example;
    }
    return api.setTeaching(course.id, patch, current.round);
  }
  function subjectLabel(subj) {
    if (global.Subjects && Subjects.registry && Subjects.registry[subj] && Subjects.registry[subj].name) {
      return Subjects.registry[subj].name;
    }
    var fallback = {
      english: '英语', math: '数学', physics: '物理',
      chemistry: '化学', biology: '生物', chinese: '语文',
      extracurricular: '课外拓展', general: '学习'
    };
    return fallback[subj] || subj || '学习';
  }
  function goDoubt(course, doubt, ask) {
    if (moving) return;
    if (course && course.isGenericPage) {
      if (course.pageKind === 'chineseWorkbench' && global.App && typeof App.go === 'function') {
        App.go('chineseWorkbench');
      } else if (course.pageKind && global.App && typeof App.go === 'function') {
        App.go(course.pageKind);
      }
      if (global.DoubtAnnotator && typeof DoubtAnnotator.highlightDoubt === 'function' && doubt && doubt.id) {
        setTimeout(function () { DoubtAnnotator.highlightDoubt(doubt.id); }, 260);
      }
      return;
    }
    if (course && course.subject === 'extracurricular') {
      if (global.Pages && Pages.extracurricular && typeof Pages.extracurricular.openLesson === 'function') {
        Pages.extracurricular.openLesson(course.id);
      } else if (global.App && typeof App.go === 'function') {
        App.go('extracurricular');
      }
      if (global.DoubtAnnotator && typeof DoubtAnnotator.highlightDoubt === 'function' && doubt && doubt.id) {
        setTimeout(function () { DoubtAnnotator.highlightDoubt(doubt.id); }, 260);
      }
      return;
    }
    var viewEl = document.getElementById('view');
    var sourceRoot = viewEl ? viewEl.firstElementChild : null;
    var result = safeLocation(course, doubt); if (!result.ok) { UI.toast(result.reason || '位置未保存，请重试。'); return; }
    moving = true;
    Store.flush().then(function (saved) {
      if (!saved.ok || saved.pending) throw new Error(saved.error || '位置未保存');
      if (sourceRoot && sourceRoot.isConnected === false) return;
      pendingJump = { key: course.key, anchor: doubt.anchor || { y: 0 }, ask: ask ? doubt : null, doubtId: doubt.id };
      LearningUI.openCourse(course.subject, course.subject === 'english' ? course.id.slice(2) : course.id, course.id.indexOf('M:') === 0 ? 'materials' : 'lessons');
    }).catch(function (error) { UI.toast('暂未打开原文：' + error.message); }).then(function () { moving = false; });
  }
  function changeDoubt(course, doubt, resolved, repaint) {
    var result = StudySupport.resolveDoubt(course, doubt.id, resolved); if (!result.ok) { UI.toast(result.reason); return; }
    Store.flush().then(function (saved) {
      if (!saved.ok || saved.pending) throw new Error(saved.error || '保存尚未完成');
      repaint();
      if (global.DoubtAnnotator && typeof DoubtAnnotator.renderPins === 'function') {
        DoubtAnnotator.renderPins();
        DoubtAnnotator.syncEntryButtons();
      }
    }).catch(function (error) { UI.toast('疑惑状态暂未保存：' + error.message); });
  }
  function deleteDoubtRow(course, doubt, repaint) {
    if (!StudySupport.removeDoubt) return;
    var result = StudySupport.removeDoubt(course, doubt.id);
    if (!result || !result.ok) { UI.toast((result && result.reason) || '删除失败'); return; }
    if (result.captureId && global.DoubtAnnotator && typeof DoubtAnnotator.deleteCapturePng === 'function') {
      DoubtAnnotator.deleteCapturePng(result.captureId);
    }
    Store.flush().then(function () {
      repaint();
      if (global.DoubtAnnotator && typeof DoubtAnnotator.renderPins === 'function') {
        DoubtAnnotator.renderPins();
        DoubtAnnotator.syncEntryButtons();
      }
      UI.toast('已删除该条疑惑批注。');
    }).catch(function (error) { UI.toast('删除未完成：' + error.message); });
  }
  function doubtRow(course, doubt, repaint) {
    var content = StudySupport.doubtContent(doubt);
    var loc = doubt.region && doubt.region.sectionTitle;
    var needReply = !!content.clarify;
    var quote = content.quote ? h('blockquote', [
      global.ChatMarkdown ? ChatMarkdown.render(content.quote) : h('span', { text: content.quote })
    ]) : null;
    var qaNode = (Array.isArray(doubt.qa) && doubt.qa.length)
      ? h('details.doubt-qa-details', [
          h('summary', { text: '问答记录 · ' + doubt.qa.length + ' 轮' }),
          h('div.doubt-qa-list', doubt.qa.map(function (turn) {
            return h('div.doubt-qa-item', [
              turn.q ? h('div.doubt-qa-q', { text: '问：' + turn.q }) : null,
              turn.a ? h('div.doubt-qa-a', { text: '答：' + turn.a }) : null
            ]);
          }))
        ])
      : null;
    var thumbNode = (doubt.capture && doubt.capture.url)
      ? h('button.study-doubt-preview', {
          type: 'button', 'aria-label': '放大批注截图',
          onclick: function () {
            if (global.DoubtAnnotator && typeof DoubtAnnotator.openImageLightbox === 'function') {
              DoubtAnnotator.openImageLightbox(doubt.capture.url, content.note || loc || '');
            }
          }
        }, [h('img.study-doubt-thumb', { src: doubt.capture.url, alt: '批注截图', loading: 'lazy', onload: notifyAnnotLayoutSync })])
      : null;
    var btns = [
      button('回到原文', function () { goDoubt(course, doubt, false); })
    ];
    if (!course.isGenericPage && course.subject !== 'extracurricular') {
      btns.push(button('问 AI', function () { goDoubt(course, doubt, true); }));
    }
    if (global.DoubtAnnotator && typeof DoubtAnnotator.openDetailPopover === 'function') {
      btns.push(button(needReply ? '补充说明' : (content.note ? '编辑批注' : '补充批注'), function (ev) {
        var r = ev && ev.target && ev.target.getBoundingClientRect ? ev.target.getBoundingClientRect() : null;
        DoubtAnnotator.openDetailPopover(course, doubt, r, true);
      }, needReply));
    }
    btns.push(button(doubt.resolvedAt ? '仍有疑惑' : '已弄懂', function () { changeDoubt(course, doubt, !doubt.resolvedAt, repaint); }));
    if (StudySupport.removeDoubt) {
      btns.push(button('删除', function () { deleteDoubtRow(course, doubt, repaint); }));
    }
    return h('article.study-doubt-row' + (needReply ? '.has-gemini-msg' : ''), [
      loc ? h('div.study-doubt-meta-line', { text: loc }) : null,
      needReply ? h('p.study-doubt-clarify', { text: content.clarify }) : null,
      h('div.study-doubt-content', [
        thumbNode,
        h('div.study-doubt-text', [
          content.note ? h('p.study-doubt-note', { text: content.note }) : null,
          quote && (thumbNode || content.note) ? h('details.study-doubt-source', [
            h('summary', { text: '查看原文摘录' }), quote
          ]) : quote,
          qaNode
        ])
      ]),
      h('div.btn-row', btns)
    ]);
  }
  function panel(course) {
    var rows = StudySupport.doubts(course), resolved = StudySupport.doubts(course, true).filter(function (d) { return d.resolvedAt; });
    if (!rows.length && !resolved.length) return null;
    function redraw() { refreshDoubts(course); }
    var pinToggleBtn = (global.DoubtAnnotator && typeof DoubtAnnotator.togglePinsVisible === 'function' && rows.length)
      ? button(DoubtAnnotator.isPinsVisible() ? '隐藏页内标框' : '显示页内标框', function () {
          DoubtAnnotator.togglePinsVisible();
          redraw();
        })
      : null;
    // 只给需要答复的疑惑提级。普通记录收在一行，进课不必翻过往日的截图和对话。
    var pending = [], others = [];
    rows.forEach(function (row) {
      (StudySupport.doubtContent(row).clarify ? pending : others).push(row);
    });
    var ordered = pending.concat(others);
    var count = Math.max(3, pending.length);
    var fold = h('details.study-doubts', [
      h('summary.study-doubts-head-row', [
        h('span.study-doubts-title', { text: '本课疑惑' }),
        h('span.study-doubts-count', { text: rows.length ? rows.length + ' 处' : '已弄懂 ' + resolved.length + ' 处' }),
        pending.length ? h('span.study-doubts-pending', { text: pending.length + ' 处待补充' }) : null
      ])
    ]);
    // 展开后再排版历史截图与问答，避免进课时解析已折叠的长记录。
    var mounted = false;
    fold.addEventListener('toggle', function () {
      if (fold.open && !mounted) {
        fold.appendChild(h('div.study-doubts-body', [
          pinToggleBtn ? h('div.study-doubts-tools', [pinToggleBtn]) : null,
          ordered.slice(0, count).map(function (d) { return doubtRow(course, d, redraw); }),
          ordered.length > count ? LearningUI.detail('其余 ' + (ordered.length - count) + ' 处疑惑', ordered.slice(count).map(function (d) { return doubtRow(course, d, redraw); })) : null,
          rows.length && resolved.length ? LearningUI.detail('已弄懂 ' + resolved.length + ' 处', resolved.map(function (d) { return doubtRow(course, d, redraw); }))
            : !rows.length ? resolved.map(function (d) { return doubtRow(course, d, redraw); }) : null
        ]));
        mounted = true;
      }
      notifyAnnotLayoutSync();
    }, true);
    return fold;
  }
  function refreshDoubts(course) {
    var now = StudySupport.current(); if (!now || now.key !== course.key) return;
    var root = document.querySelector('#view .science-reading,#view .teaching-sheet'); if (!root) return;
    var old = document.querySelector('#view .study-doubts'), replacement = panel(now);
    if (old && replacement && old.open) replacement.open = true;
    if (old) old.remove();
    if (replacement && root.parentNode) root.parentNode.insertBefore(replacement, root);
    if (old || replacement) notifyAnnotLayoutSync();
  }
  function markDoubt(snapshot) {
    var course = StudySupport.current();
    if (!course || !snapshot.node.isConnected || snapshot.key !== StudyAssist.identity()) return;
    var node = snapshot.anchorNode || snapshot.node, position = anchor(snapshot.node, node), top = node.getBoundingClientRect ? node.getBoundingClientRect().top : 0;
    var result = StudySupport.addDoubt(course, Object.assign({}, snapshot, { text: snapshot.quoteText || snapshot.text }), position); if (!result.ok) { UI.toast(result.reason); return; }
    Store.flush().then(function (saved) {
      if (!saved.ok || saved.pending) throw new Error(saved.error || '保存尚未完成');
      if (!snapshot.node.isConnected) return;
      refreshDoubts(course);
      if (node.getBoundingClientRect && global.scrollBy) scrollBy(0, node.getBoundingClientRect().top - top);
      UI.toast(result.existing ? '已在本课疑惑中。' : '已记入本课疑惑。');
    }).catch(function (error) { UI.toast('疑惑暂未保存：' + error.message); });
  }
  function onPageRendered(opts) {
    var lastSig = prevCourseSig;
    prevCourseSig = '';
    var course = StudySupport.current(), root = document.querySelector('#view .science-reading,#view .teaching-sheet');
    if (!course || !root) return;
    refreshDoubts(course); active = { course: course, root: root, restoring: false, lastSaved: '' };
    var jump = pendingJump && pendingJump.key === course.key ? pendingJump : null; pendingJump = null;
    var isSameViewRerender = !!(lastSig && lastSig === courseSig(course) && !jump && !(opts && opts.routeSwitch));
    var saved = jump ? jump.anchor : StudySupport.position(course);
    if (saved && ((saved.y || 0) > 100 || jump)) restore(saved, jump && jump.ask, { silent: isSameViewRerender });
    if (jump && jump.doubtId && global.DoubtAnnotator && typeof DoubtAnnotator.highlightDoubt === 'function') {
      setTimeout(function () { DoubtAnnotator.highlightDoubt(jump.doubtId); }, 280);
    }
  }
  if (global.addEventListener) {
    var scheduleCaptureAfterScroll = function (delayMs) {
      cancelDeferredCapture();
      saveTimer = setTimeout(function () {
        saveTimer = null;
        if (!active || active.restoring || !active.root.isConnected) return;
        var isPenMoving = !!(global.TabletMode && typeof TabletMode.isPenScrolling === 'function' && TabletMode.isPenScrolling());
        if (isPenMoving || (Date.now() - lastScrollAt) < 750) {
          scheduleCaptureAfterScroll(500);
          return;
        }
        var runDeferred = function () {
          idleHandle = 0;
          if (!active || active.restoring || !active.root.isConnected) return;
          var penBusy = !!(global.TabletMode && typeof TabletMode.isPenScrolling === 'function' && TabletMode.isPenScrolling());
          if (penBusy || (Date.now() - lastScrollAt) < 750) {
            scheduleCaptureAfterScroll(500);
            return;
          }
          captureNow(true);
        };
        if (typeof global.requestIdleCallback === 'function') {
          idleHandle = global.requestIdleCallback(runDeferred, { timeout: 1500 });
        } else {
          runDeferred();
        }
      }, delayMs || 900);
    };
    global.addEventListener('scroll', function () {
      if (!active || active.restoring) return;
      lastScrollAt = Date.now();
      scheduleCaptureAfterScroll(900);
    }, { passive: true });
    ['wheel', 'touchstart', 'pointerdown'].forEach(function (event) { global.addEventListener(event, stopRestore, { passive: true }); });
    global.addEventListener('keydown', function (event) { if (['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].indexOf(event.key) >= 0) stopRestore(); });
    global.addEventListener('pagehide', function () { cancelDeferredCapture(); captureNow(false); });
  }
  function copyTextToClipboard(str) {
    if (global.navigator && global.navigator.clipboard && typeof global.navigator.clipboard.writeText === 'function') {
      return global.navigator.clipboard.writeText(str);
    }
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement('textarea');
        ta.value = str;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        resolve();
      } catch (e) { reject(e); }
    });
  }
  global.Pages.studyDoubts = { title: '我的疑惑', sub: '回看批注、截图和问答。', render: function () {
    var rows = StudySupport.allDoubts(false).slice().sort(function (a, b) {
      var ca = (a.doubt && a.doubt.geminiReview && a.doubt.geminiReview.status === 'clarify' && !a.doubt.geminiReview.repliedAt) ? 1 : 0;
      var cb = (b.doubt && b.doubt.geminiReview && b.doubt.geminiReview.status === 'clarify' && !b.doubt.geminiReview.repliedAt) ? 1 : 0;
      if (ca !== cb) return cb - ca;
      return String((b.doubt && (b.doubt.updatedAt || b.doubt.createdAt)) || '').localeCompare(String((a.doubt && (a.doubt.updatedAt || a.doubt.createdAt)) || ''));
    });
    var resolvedRows = StudySupport.allDoubts(true).filter(function (r) { return r && r.doubt && r.doubt.resolvedAt; });
    var unreadClarifyCount = rows.filter(function (r) {
      return r && r.doubt && r.doubt.geminiReview && r.doubt.geminiReview.status === 'clarify' && !r.doubt.geminiReview.repliedAt;
    }).length;
    var copyBtn = (rows.length && global.DoubtAnnotator && typeof DoubtAnnotator.buildGeminiMarkdown === 'function')
      ? button('一键复制摘要给 Gemini', function () {
          var md = DoubtAnnotator.buildGeminiMarkdown();
          if (!md) return;
          copyTextToClipboard(md).then(function () {
            UI.toast('已复制全部待处理疑惑与截图路径摘要，可直接贴给 Gemini。');
          }).catch(function () {
            UI.toast('复制失败，请直接让本机 Gemini 读取学情快照。');
          });
        }, true)
      : null;
    var repaintDoubts = function () { if (App.current() === 'studyDoubts') App.rerender(); };
    return h('div.library-page', [
      h('div.btn-row', [button('返回今日任务', function () { App.go('today'); }), copyBtn]),
      h('h2', { text: '还有 ' + rows.length + ' 处待处理疑惑' + (unreadClarifyCount ? ('（' + unreadClarifyCount + ' 处待补充）') : '') }),
      rows.length ? rows.map(function (row) { return UI.card(subjectLabel(row.course.subject) + ' · ' + row.course.title, null, doubtRow(row.course, row.doubt, repaintDoubts)); }) : h('p', { text: '学习时点「圈选疑惑」或选中原文，就能记下问题。' }),
      resolvedRows.length ? LearningUI.detail('已解决归档（' + resolvedRows.length + ' 处）', resolvedRows.slice(0, 30).map(function (row) { return UI.card(subjectLabel(row.course.subject) + ' · ' + row.course.title, null, doubtRow(row.course, row.doubt, repaintDoubts)); })) : null
    ]);
  } };
  global.StudyExperience = { beforeRender: beforeRender, onPageRendered: onPageRendered, captureNow: captureNow, markDoubt: markDoubt, goDoubt: goDoubt, refreshDoubts: refreshDoubts, buildAnchor: anchor };
})(window);
