/* ==========================================================================
   pages-extracurricular.js — 课外拓展微课书架与深度电子书阅读器
   职责：渲染课外微课书架、4 篇 10 课目录与深度电子书阅读页。
   边界（B1/B2）：阅读状态仅存于 Store.get().extracurricular，与高考六科
   progress / attempts / reviews / StudyFlow / Remediation / Mastery / StarMap 物理隔离；
   零选择题、零做题压力，支持「问 AI」侧滑伴读。
   ========================================================================== */
(function (global) {
  'use strict';

  var Pages = global.Pages = global.Pages || {};
  var h = UI.h;

  var viewMode = 'shelf'; /* 'shelf' | 'lesson' */
  var activeCourseId = 'llm-from-scratch';
  var activeLessonId = '';
  var scrollListener = null;
  var lightboxEl = null;
  var lightboxKeyListener = null;
  var lightboxReturnFocus = null;

  function data() {
    return global.EXTRACURRICULAR_DATA || {
      version: 1,
      title: '课外拓展微课书架',
      subtitle: '',
      courses: [],
      lessons: {}
    };
  }

  function ecState() {
    var S = Store.get();
    if (!S.extracurricular || typeof S.extracurricular !== 'object' || Array.isArray(S.extracurricular)) {
      S.extracurricular = {
        version: 1,
        lastCourseId: 'llm-from-scratch',
        lastLessonId: '',
        readLessons: {},
        positions: {}
      };
    }
    if (!S.extracurricular.readLessons || typeof S.extracurricular.readLessons !== 'object') {
      S.extracurricular.readLessons = {};
    }
    if (!S.extracurricular.positions || typeof S.extracurricular.positions !== 'object') {
      S.extracurricular.positions = {};
    }
    return S.extracurricular;
  }

  function findCourse(cid) {
    var d = data();
    var list = Array.isArray(d.courses) ? d.courses : [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === cid) return list[i];
    }
    return list[0] || null;
  }

  function findLesson(lid) {
    var d = data();
    return (d.lessons && d.lessons[lid]) || null;
  }

  function isLessonRead(lid) {
    var st = ecState();
    return !!(st.readLessons && st.readLessons[lid] && st.readLessons[lid].readAt);
  }

  function markLessonRead(lid, readFlag) {
    var lesson = findLesson(lid);
    if (!lesson) return;
    var st = ecState();
    if (readFlag) {
      st.readLessons[lid] = {
        readAt: new Date().toISOString(),
        courseId: lesson.course_id || activeCourseId
      };
    } else {
      delete st.readLessons[lid];
    }
    Store.save(true);
  }

  function closeLightbox() {
    if (lightboxKeyListener && typeof document !== 'undefined' && document.removeEventListener) {
      document.removeEventListener('keydown', lightboxKeyListener, true);
      lightboxKeyListener = null;
    }
    if (lightboxEl && lightboxEl.parentNode) {
      lightboxEl.parentNode.removeChild(lightboxEl);
    }
    lightboxEl = null;
    var backEl = lightboxReturnFocus;
    lightboxReturnFocus = null;
    if (backEl && typeof backEl.focus === 'function') {
      try { backEl.focus(); } catch (_) {}
    }
  }

  function openLightbox(fig, triggerEl) {
    if (!fig || !fig.src || typeof document === 'undefined' || !document.body) return;
    closeLightbox();
    lightboxReturnFocus = triggerEl || null;

    var closeBtn = h('button.ec-lightbox-close', {
      type: 'button',
      'aria-label': '关闭放大图',
      text: '✕',
      onclick: closeLightbox
    });
    var captionText = [fig.title, fig.caption].filter(Boolean).join(' — ');
    var panel = h('div.ec-lightbox-dialog', {
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': fig.title || fig.alt || '插图放大查看',
      onclick: function (e) { if (e && e.stopPropagation) e.stopPropagation(); }
    }, [
      h('div.ec-lightbox-bar', [
        h('span.ec-lightbox-title', { text: fig.title || fig.alt || '插图细节' }),
        closeBtn
      ]),
      h('div.ec-lightbox-stage', [
        h('img.ec-lightbox-img', {
          src: fig.src,
          alt: fig.alt || fig.title || ''
        })
      ]),
      captionText ? h('p.ec-lightbox-caption', renderInlineNodes(fig.caption || fig.title)) : null
    ]);

    var overlay = h('div.ec-lightbox-backdrop', {
      onclick: closeLightbox
    }, [panel]);

    lightboxKeyListener = function (e) {
      if (e && (e.key === 'Escape' || e.keyCode === 27)) {
        if (e.preventDefault) e.preventDefault();
        if (e.stopPropagation) e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        closeLightbox();
      }
    };
    if (document.addEventListener) {
      document.addEventListener('keydown', lightboxKeyListener, true);
    }
    document.body.appendChild(overlay);
    lightboxEl = overlay;
    if (typeof closeBtn.focus === 'function') {
      try { closeBtn.focus(); } catch (_) {}
    }
  }

  function cleanupScrollListener() {
    if (scrollListener && global.removeEventListener) {
      global.removeEventListener('scroll', scrollListener);
      scrollListener = null;
    }
    closeLightbox();
  }

  function bindScrollProgress() {
    cleanupScrollListener();
    if (!global.addEventListener || typeof document === 'undefined') return;
    scrollListener = function () {
      var bar = document.getElementById('ecReadProgressBar');
      if (!bar) {
        cleanupScrollListener();
        return;
      }
      var docEl = document.documentElement || document.body;
      var scrollTop = global.pageYOffset || docEl.scrollTop || 0;
      var scrollHeight = Math.max(1, (docEl.scrollHeight || 1) - (docEl.clientHeight || global.innerHeight || 0));
      var pct = Math.max(0, Math.min(100, Math.round((scrollTop / scrollHeight) * 100)));
      bar.style.width = pct + '%';
    };
    global.addEventListener('scroll', scrollListener, { passive: true });
  }

  /**
   * 轻量行内富文本解析：把 `code` 与 **bold** 转为 DOM 节点，
   * 保留 $...$ / $$...$$ 供 KaTeX 自动渲染，避免 innerHTML 注入风险。
   */
  function renderInlineNodes(text) {
    var raw = String(text || '');
    var nodes = [];
    var pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g;
    var lastIdx = 0;
    var match;
    while ((match = pattern.exec(raw)) !== null) {
      if (match.index > lastIdx) {
        nodes.push(raw.slice(lastIdx, match.index));
      }
      var token = match[0];
      if (token.indexOf('**') === 0 && token.length > 4) {
        nodes.push(h('strong', { text: token.slice(2, -2) }));
      } else if (token.indexOf('`') === 0 && token.length > 2) {
        nodes.push(h('code', { text: token.slice(1, -1) }));
      } else {
        nodes.push(token);
      }
      lastIdx = pattern.lastIndex;
    }
    if (lastIdx < raw.length) {
      nodes.push(raw.slice(lastIdx));
    }
    return nodes.length ? nodes : [raw];
  }

  function openLesson(lid, cid) {
    var lesson = findLesson(lid);
    if (!lesson) return;
    activeCourseId = cid || lesson.course_id || activeCourseId;
    activeLessonId = lid;
    viewMode = 'lesson';
    var st = ecState();
    st.lastCourseId = activeCourseId;
    st.lastLessonId = activeLessonId;
    Store.save(true);
    if (global.App && typeof App.go === 'function') {
      App.go('extracurricular', { history: false });
    }
  }

  function openShelf(cid) {
    cleanupScrollListener();
    if (cid && findCourse(cid)) {
      activeCourseId = cid;
      ecState().lastCourseId = activeCourseId;
      Store.save(true);
    }
    viewMode = 'shelf';
    activeLessonId = '';
    if (global.App && typeof App.go === 'function') {
      App.go('extracurricular', { history: false });
    }
  }

  /* ---------------- 视图 1：课外微课书架与专题目录 ---------------- */
  function renderShelf() {
    cleanupScrollListener();
    var d = data();
    var courses = Array.isArray(d.courses) ? d.courses : [];
    var st = ecState();
    if (st.lastCourseId && findCourse(st.lastCourseId)) {
      activeCourseId = st.lastCourseId;
    }
    var course = findCourse(activeCourseId);
    if (!course) {
      return h('div.ec-container', [
        UI.card('课外拓展微课书架', '暂无课程数据', h('p', { text: '请先运行 python -X utf8 tools/build_extracurricular.py 生成课外拓展数据层。' }))
      ]);
    }

    var lessonIds = Array.isArray(course.lesson_ids) ? course.lesson_ids : [];
    var readCount = lessonIds.filter(isLessonRead).length;
    var totalCount = lessonIds.length;
    var hasLastInCourse = !!(st.lastLessonId && lessonIds.indexOf(st.lastLessonId) >= 0 && findLesson(st.lastLessonId));
    var resumeId = hasLastInCourse ? st.lastLessonId : (lessonIds.find(function (id) { return !isLessonRead(id); }) || lessonIds[0] || '');
    var resumeLesson = resumeId ? findLesson(resumeId) : null;
    var totalWords = course.total_words || d.total_words || 0;
    var wordLabel = totalWords >= 10000 ? (totalWords / 10000).toFixed(1) + ' 万字' : totalWords + ' 字';

    var shelfTabs = courses.length > 1 ? h('div.ec-shelf-bar', [
      h('div.ec-shelf-tabs', courses.map(function (c) {
        return h('button.ec-shelf-tab' + (c.id === course.id ? '.is-active' : ''), {
          type: 'button',
          text: c.title,
          onclick: function () { openShelf(c.id); }
        });
      }))
    ]) : null;

    var heroActions = [];
    if (resumeLesson) {
      var isResume = !!(hasLastInCourse && st.lastLessonId === resumeLesson.id);
      heroActions.push(h('button.btn.primary', {
        type: 'button',
        text: (isResume ? '继续阅读：第 ' : '开始第 ') + resumeLesson.order + ' 课 · ' + resumeLesson.title.split('：')[0],
        onclick: function () { openLesson(resumeLesson.id, course.id); }
      }));
    }

    var hero = h('section.ec-hero-card', [
      h('div.ec-hero-top', [
        h('div', [
          h('div.ec-hero-badges', [
            h('span.ec-pill', { text: course.badge || '课外拓展 · 深度微课' }),
            h('span.ec-pill.is-gold', { text: '零做题感 · 纯粹阅读' }),
            h('span.ec-pill.is-neutral', { text: '不计入高考排程与掌握度' })
          ]),
          h('h2.ec-hero-title', { text: course.title }),
          h('p.ec-hero-sub', { text: course.subtitle || '' }),
          course.description ? h('p.ec-hero-desc', { text: course.description }) : null
        ])
      ]),
      h('div.ec-hero-footer', [
        h('div.ec-hero-stats', [
          h('span', ['共 ', h('b', { text: (course.parts || []).length + ' 篇 · ' + totalCount + ' 课' })]),
          h('span', ['总篇幅 ', h('b', { text: wordLabel })]),
          h('span', ['已读进度 ', h('b', { text: readCount + ' / ' + totalCount + ' 课' })]),
          course.estimated_hours ? h('span', ['预计总时长 ', h('b', { text: course.estimated_hours })]) : null
        ]),
        h('div.ec-hero-actions', heroActions)
      ])
    ]);

    var partBlocks = (course.parts || []).map(function (part) {
      var pLessons = (part.lessons || []).map(findLesson).filter(Boolean);
      var pRead = pLessons.filter(function (l) { return isLessonRead(l.id); }).length;

      return h('section.ec-part-block', [
        h('header.ec-part-header', [
          h('div.ec-part-title-row', [
            h('h3.ec-part-title', { text: part.title }),
            h('span.ec-pill.is-neutral', { text: '已读 ' + pRead + ' / ' + pLessons.length + ' 课' })
          ]),
          part.summary ? h('p.ec-part-summary', { text: part.summary }) : null
        ]),
        h('div.ec-lesson-list', pLessons.map(function (lesson) {
          var read = isLessonRead(lesson.id);
          var wCount = lesson.word_count || 3200;
          var tags = Array.isArray(lesson.tags) ? lesson.tags : [];

          return h('article.ec-lesson-card' + (read ? '.is-read' : ''), {
            tabindex: '0',
            role: 'button',
            'aria-label': '打开第 ' + lesson.order + ' 课：' + lesson.title,
            onclick: function () { openLesson(lesson.id, course.id); },
            onkeydown: function (e) {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openLesson(lesson.id, course.id);
              }
            }
          }, [
            h('div.ec-lesson-num', { text: (lesson.order < 10 ? '0' : '') + lesson.order }),
            h('div.ec-lesson-main', [
              h('div.ec-lesson-title-row', [
                h('h4.ec-lesson-title', { text: lesson.title })
              ]),
              h('p.ec-lesson-sub', { text: lesson.subtitle || '' }),
              h('div.ec-lesson-meta', [
                h('span.ec-tag', { text: '约 ' + (lesson.estimated_minutes || 14) + ' 分钟' }),
                h('span.ec-tag', { text: wCount + ' 字' })
              ].concat(tags.map(function (t) {
                return h('span.ec-tag', { text: t });
              })))
            ]),
            h('div.ec-lesson-right', [
              h('span.ec-read-badge' + (read ? '' : '.is-unread'), { text: read ? '✓ 已读' : '未读' })
            ])
          ]);
        }))
      ]);
    });

    return h('div.ec-container', [shelfTabs, hero].concat(partBlocks));
  }

  function renderFigureCard(fig) {
    if (!fig || !fig.src) return null;
    var triggerBtn = h('button.ec-figure-trigger', {
      type: 'button',
      'aria-label': '点击放大查看：' + (fig.title || fig.alt || '课程配图'),
      onclick: function () { openLightbox(fig, triggerBtn); }
    }, [
      h('img.ec-figure-img', {
        src: fig.src,
        alt: fig.alt || fig.title || '',
        loading: 'lazy'
      }),
      h('span.ec-figure-zoom-hint', { text: '点击放大 ⤢', 'aria-hidden': 'true' })
    ]);
    return h('figure.ec-figure-card', [
      fig.title ? h('div.ec-figure-title', { text: '◈ 图解实证 · ' + fig.title }) : null,
      triggerBtn,
      fig.caption ? h('figcaption.ec-figure-caption', renderInlineNodes(fig.caption)) : null
    ]);
  }

  function renderQuoteBlock(qb) {
    if (!qb || !Array.isArray(qb.lines) || !qb.lines.length) return null;
    return h('aside.ec-quote-block', [
      qb.label ? h('div.ec-quote-label', { text: qb.label }) : null,
      h('div.ec-quote-body', qb.lines.map(function (line) {
        return h('p.ec-quote-line', renderInlineNodes(line));
      }))
    ]);
  }

  /* ---------------- 视图 2：深度电子书阅读器 ---------------- */
  function renderSectionBlock(sec, lessonId) {
    var secDomId = 'ec-' + lessonId + '-' + sec.id;
    var children = [
      h('h3.ec-section-title', { id: secDomId, text: sec.title })
    ];

    var figs = Array.isArray(sec.figures) ? sec.figures : [];
    var figsByPara = {};
    var trailingFigs = [];
    var paras = Array.isArray(sec.paragraphs) ? sec.paragraphs : [];
    figs.forEach(function (fig) {
      if (!fig || !fig.src) return;
      var idx = typeof fig.after_paragraph === 'number' ? fig.after_paragraph : -1;
      if (idx >= 0 && idx < paras.length) {
        if (!figsByPara[idx]) figsByPara[idx] = [];
        figsByPara[idx].push(fig);
      } else {
        trailingFigs.push(fig);
      }
    });

    var qb = sec.quote_block && Array.isArray(sec.quote_block.lines) ? sec.quote_block : null;
    var qbIdx = (qb && typeof qb.after_paragraph === 'number' && qb.after_paragraph >= 0 && qb.after_paragraph < paras.length)
      ? qb.after_paragraph : -1;

    paras.forEach(function (para, pIdx) {
      children.push(h('p.ec-paragraph', renderInlineNodes(para)));
      if (qb && qbIdx === pIdx) {
        children.push(renderQuoteBlock(qb));
      }
      if (figsByPara[pIdx]) {
        figsByPara[pIdx].forEach(function (fig) {
          children.push(renderFigureCard(fig));
        });
      }
    });

    if (qb && qbIdx < 0) {
      children.push(renderQuoteBlock(qb));
    }
    trailingFigs.forEach(function (fig) {
      children.push(renderFigureCard(fig));
    });

    if (sec.callout && sec.callout.body) {
      var cType = sec.callout.type || 'insight';
      var typeCls = cType === 'analogy' ? '.is-analogy' : ((cType === 'caution' || cType === 'warning') ? '.is-caution' : '');
      var icon = cType === 'analogy' ? '✦ 比喻点睛 · ' : ((cType === 'caution' || cType === 'warning') ? '◆ 认知校准 · ' : '● 核心洞察 · ');
      children.push(h('aside.ec-callout' + typeCls, [
        h('h4.ec-callout-title', { text: icon + (sec.callout.title || '要点') }),
        h('p.ec-callout-body', renderInlineNodes(sec.callout.body))
      ]));
    }

    if (sec.diagram && sec.diagram.svg) {
      var canvas = h('div.ec-diagram-canvas');
      canvas.innerHTML = String(sec.diagram.svg);
      children.push(h('figure.ec-diagram-card', [
        sec.diagram.title ? h('div.ec-diagram-title', { text: '▣ 原理图解 · ' + sec.diagram.title }) : null,
        canvas,
        sec.diagram.caption ? h('figcaption.ec-diagram-caption', renderInlineNodes(sec.diagram.caption)) : null
      ]));
    }

    if (sec.table && Array.isArray(sec.table.headers) && Array.isArray(sec.table.rows)) {
      children.push(h('div.ec-table-wrap', [
        sec.table.title ? h('div.ec-table-caption', { text: sec.table.title }) : null,
        h('table.ec-table', [
          h('thead', [
            h('tr', sec.table.headers.map(function (th) { return h('th', renderInlineNodes(th)); }))
          ]),
          h('tbody', sec.table.rows.map(function (row) {
            return h('tr', (row || []).map(function (td) { return h('td', renderInlineNodes(td)); }));
          }))
        ])
      ]));
    }

    if (sec.math_window && Array.isArray(sec.math_window.paragraphs) && sec.math_window.paragraphs.length) {
      children.push(h('details.ec-math-window.course-reference-inline.course-reference-ready', [
        h('summary.ec-math-summary', { text: '∑ ' + (sec.math_window.title || '数理小窗：给高中理科生的轻桥接') }),
        h('div.ec-math-body', sec.math_window.paragraphs.map(function (mp) {
          return h('p', renderInlineNodes(mp));
        }))
      ]));
    }

    return h('section.ec-section', children);
  }

  function renderLessonReader() {
    var lesson = findLesson(activeLessonId);
    if (!lesson) return renderShelf();
    var course = findCourse(lesson.course_id || activeCourseId);
    var lessonIds = (course && Array.isArray(course.lesson_ids)) ? course.lesson_ids : [];
    var curIdx = lessonIds.indexOf(lesson.id);
    var prevId = curIdx > 0 ? lessonIds[curIdx - 1] : '';
    var nextId = (curIdx >= 0 && curIdx < lessonIds.length - 1) ? lessonIds[curIdx + 1] : '';
    var read = isLessonRead(lesson.id);

    var progressTrack = h('div.ec-read-progress-track', [
      h('div.ec-read-progress-bar#ecReadProgressBar')
    ]);

    var lessonSelect = h('select.ec-select', {
      'aria-label': '快速切换课程章节',
      onchange: function (e) {
        if (e.target && e.target.value) openLesson(e.target.value, course && course.id);
      }
    }, lessonIds.map(function (lid) {
      var l = findLesson(lid);
      if (!l) return null;
      var opt = h('option', {
        value: l.id,
        text: (isLessonRead(l.id) ? '✓ ' : '') + '第 ' + l.order + ' 课 · ' + l.title
      });
      if (l.id === lesson.id) opt.selected = true;
      return opt;
    }));

    var topbar = h('div.ec-reader-topbar', [
      h('div.ec-reader-nav-left', [
        h('button.btn', {
          type: 'button',
          text: '← 返回微课目录',
          onclick: function () { openShelf(course && course.id); }
        }),
        lessonSelect
      ]),
      h('div.ec-reader-nav-right', [
        prevId ? h('button.btn', {
          type: 'button',
          text: '上一课',
          onclick: function () { openLesson(prevId, course && course.id); }
        }) : null,
        h('button.btn' + (read ? '' : '.primary'), {
          type: 'button',
          text: read ? '✓ 已标记已读（点击取消）' : '标记本课已读',
          onclick: function () {
            markLessonRead(lesson.id, !read);
            if (global.App && typeof App.go === 'function') App.go('extracurricular', { history: false, scroll: false });
          }
        }),
        nextId ? h('button.btn', {
          type: 'button',
          text: '下一课 →',
          onclick: function () { openLesson(nextId, course && course.id); }
        }) : null
      ])
    ]);

    var outlineBar = h('nav.ec-outline-bar', { 'aria-label': '本课小节导航' }, [
      h('span.ec-outline-label', { text: '本课目录：' })
    ].concat((lesson.sections || []).map(function (sec) {
      var targetId = 'ec-' + lesson.id + '-' + sec.id;
      return h('button.ec-outline-chip', {
        type: 'button',
        text: sec.title,
        onclick: function () {
          var el = document.getElementById(targetId);
          if (el && typeof el.scrollIntoView === 'function') {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      });
    })));

    var takeawaysCard = (Array.isArray(lesson.takeaways) && lesson.takeaways.length) ? h('section.ec-takeaways-card', [
      h('h3.ec-takeaways-title', { text: '✦ 本课带走 3 句话' }),
      h('ol.ec-takeaways-list', lesson.takeaways.map(function (item, idx) {
        return h('li.ec-takeaway-item', [
          h('span.ec-takeaway-num', { text: String(idx + 1) }),
          h('div', renderInlineNodes(item))
        ]);
      }))
    ]) : null;

    var glossaryBlock = (Array.isArray(lesson.glossary) && lesson.glossary.length) ? h('section.ec-glossary-block', [
      h('h3.ec-glossary-heading', { text: '本课核心术语速查卡' }),
      h('div.ec-glossary-grid', lesson.glossary.map(function (g) {
        return h('div.ec-glossary-card', [
          h('div.ec-glossary-term', { text: g.term }),
          h('p.ec-glossary-brief', renderInlineNodes(g.brief))
        ]);
      }))
    ]) : null;

    var footer = h('footer.ec-lesson-footer', [
      h('div.ec-footer-nav', [
        h('button.btn', {
          type: 'button',
          text: '← 返回专题目录',
          onclick: function () { openShelf(course && course.id); }
        }),
        prevId ? h('button.btn', {
          type: 'button',
          text: '← 上一课',
          onclick: function () { openLesson(prevId, course && course.id); }
        }) : null
      ]),
      h('div.ec-footer-nav', [
        h('button.btn' + (read ? '' : '.primary'), {
          type: 'button',
          text: read ? '✓ 本课已读' : '✓ 读完了，标记本课已读',
          onclick: function () {
            markLessonRead(lesson.id, !read);
            if (!read && nextId) {
              openLesson(nextId, course && course.id);
            } else if (global.App && typeof App.go === 'function') {
              App.go('extracurricular', { history: false, scroll: false });
            }
          }
        }),
        nextId ? h('button.btn.primary', {
          type: 'button',
          text: '下一课：' + (findLesson(nextId) ? findLesson(nextId).title.split('：')[0] : '') + ' →',
          onclick: function () { openLesson(nextId, course && course.id); }
        }) : null
      ])
    ]);

    var sourceCredit = (lesson.source_credit && lesson.source_credit.text) ? h('aside.ec-source-credit', [
      h('span.ec-source-label', { text: lesson.source_credit.label || '资料溯源' }),
      h('p.ec-source-text', renderInlineNodes(lesson.source_credit.text))
    ]) : null;

    var sheet = h('article.ec-book-sheet.science-reading', [
      h('header.ec-book-header.science-heading', [
        h('div.ec-book-kicker', [
          h('span.ec-pill', { text: lesson.part_title || '课外微课' }),
          h('span.ec-pill.is-gold', { text: '第 ' + lesson.order + ' / ' + (lessonIds.length || 10) + ' 课' }),
          read ? h('span.ec-pill', { text: '✓ 已读' }) : null
        ]),
        h('h2.ec-book-title', { text: lesson.title }),
        h('p.ec-book-subtitle', { text: lesson.subtitle || '' }),
        h('div.ec-book-meta-row', [
          h('span', { text: '预计阅读 ' + (lesson.estimated_minutes || 14) + ' 分钟 · 全文 ' + (lesson.word_count || 3200) + ' 字 · 选中任意段落可呼出「问 AI」伴读' }),
          h('div.ec-lesson-meta', (lesson.tags || []).map(function (t) {
            return h('span.ec-tag', { text: t });
          }))
        ])
      ]),
      outlineBar,
      lesson.lead ? h('div.ec-lead-box', renderInlineNodes(lesson.lead)) : null,
      h('div.ec-sections-wrap', (lesson.sections || []).map(function (sec) {
        return renderSectionBlock(sec, lesson.id);
      })),
      takeawaysCard,
      glossaryBlock,
      sourceCredit,
      footer
    ]);

    bindScrollProgress();
    return h('div.ec-container', [progressTrack, topbar, sheet]);
  }

  Pages.extracurricular = {
    title: function () {
      if (viewMode === 'lesson' && activeLessonId) {
        var l = findLesson(activeLessonId);
        if (l) return '第 ' + l.order + ' 课 · ' + l.title.split('：')[0];
      }
      return '课外拓展';
    },
    sub: function () {
      if (viewMode === 'lesson' && activeLessonId) {
        var l = findLesson(activeLessonId);
        if (l) return l.part_title + ' · 深度电子书微课（选中文字可问 AI）';
      }
      return '备考之余的静谧书桌 · 纯粹阅读 · 与高考六科进度物理隔离';
    },
    render: function () {
      if (viewMode === 'lesson' && activeLessonId && findLesson(activeLessonId)) {
        return renderLessonReader();
      }
      return renderShelf();
    },
    openLesson: openLesson,
    openShelf: openShelf,
    cleanup: cleanupScrollListener,
    markLessonRead: markLessonRead,
    isLessonRead: isLessonRead,
    activeLessonId: function () {
      return (viewMode === 'lesson' && activeLessonId && findLesson(activeLessonId)) ? activeLessonId : '';
    },
    activeIdentity: function () {
      if (viewMode === 'lesson' && activeLessonId && findLesson(activeLessonId)) {
        return 'extracurricular:' + activeCourseId + ':' + activeLessonId;
      }
      return '';
    }
  };
  if (global.PageLifecycle && typeof PageLifecycle.registerPageCleanup === 'function') {
    PageLifecycle.registerPageCleanup('extracurricular', 'extracurricular', cleanupScrollListener);
  }
})(window);
