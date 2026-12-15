/* ==========================================================================
   pages-kb.js — Knowledge Base（知识库）页
   Knowledge Map 是「层级索引」，Knowledge Base 是「可真正用于教学的知识卡片」。
   本页展示每张卡片的全部字段，并与 Knowledge Map / Master Plan / 错题 / 复习绑定。
   ========================================================================== */
(function (global) {
  'use strict';
  var Pages = global.Pages = global.Pages || {};
  var h = UI.h;

  var LEVEL_NAME = { 1: '基础', 2: '核心', 3: '进阶', 4: '拔高' };
  var IMP_NAME = { must: '★★★ 必备', high: '★★ 常考', normal: '★ 低频' };

  var filter = global.__kbFilter || (global.__kbFilter = {
    q: '', module: '', kb: '', level: '', importance: '', state: '', unit: ''
  });

  /* ---------- 小工具 ---------- */
  function list(icon, title, items, cls) {
    if (!items || !items.length) return null;
    return h('div', { style: { marginBottom: '10px' } }, [
      h('div', { style: { fontSize: '12px', fontWeight: '600', color: 'var(--text-2)', marginBottom: '3px' } }, icon + ' ' + title),
      h('ul', { style: { margin: '0', paddingLeft: '18px', fontSize: '12.5px', color: 'var(--text)' } },
        items.map(function (t) { return h('li', { style: { marginBottom: '2px' }, text: t }); }))
    ]);
  }

  function kv(label, value) {
    if (value == null || value === '') return null;
    return h('div', { style: { fontSize: '12.5px', marginBottom: '3px' } }, [
      h('b', { text: label + '：' }), String(value)
    ]);
  }

  /** 完整知识卡片（弹窗 / 页面内均可复用） */
  function card(e, opts) {
    opts = opts || {};
    var st = Engine.kbState(e.id);
    var mod = UI.moduleById(e.module);
    var box = h('div');

    /* 头部 */
    box.appendChild(h('div.inline', { style: { marginBottom: '8px' } }, [
      UI.badge(e.id, 'accent'),
      h('b', { style: { fontSize: '15px' }, text: e.nameCn }),
      e.nameEn ? h('span.hint', { text: e.nameEn }) : null,
      UI.badge('模块 ' + e.module + ' ' + mod.nameCn, ''),
      UI.badge(LEVEL_NAME[e.level] || ('L' + e.level), ''),
      UI.badge(IMP_NAME[e.importance] || e.importance, e.importance === 'must' ? 'warn' : '')
    ]));
    box.appendChild(h('div.inline', { style: { marginBottom: '10px' } }, [
      h('span.hint', { text: st.source==='evidence-v2'?'学习证据状态：':'历史 / 自评状态：' }),
      h('span.st-' + st.state, { style: { fontWeight: '600', fontSize: '12.5px' }, text: st.state }),
      h('span', { style: { flex: '1' } }),
      UI.select(COURSE.masteryStates.map(function (m) { return { value: m.id, label: m.nameCn }; }), st.state, {
        style: { width: '112px', padding: '2px 6px', fontSize: '12px' },
        onchange: function () {
          Engine.setKbState(e.id, this.value, '手动设置 · ' + Engine.today().date);
          UI.toast('状态已更新'); global.App.rerender();
        }
      })
    ]));

    box.appendChild(h('p.hint',{text:'内容审核：'+(e.verification_status || '待审校')+'。结构检查不等于内容质量审核。'+(st.evidence || []).slice(-1).join('')}));

    /* 绑定关系 */
    var binds = [];
    (e.skillIds || []).forEach(function (s) { binds.push(h('span.pill', { text: 'Map ' + s })); });
    (e.unitIds || []).forEach(function (u) { binds.push(h('span.pill', { text: 'Unit ' + u })); });
    (e.prereq || []).forEach(function (p) { var k=Engine.kbGet(p); binds.push(h('button.btn.sm', { text: '先学：' + (k?k.nameCn:p), onclick:function(){openCard(p);} })); });
    (e.related || []).forEach(function (r) {
      binds.push(h('button.btn.sm', { text: '关联：' + ((Engine.kbGet(r)||{}).nameCn || r),
        onclick: function () { if (Engine.kbGet(r)) openCard(r); } }));
    });
    box.appendChild(h('div.inline', { style: { marginBottom: '12px', gap: '5px' } }, binds));

    /* 教学内容 */
    box.appendChild(kv('是什么', e.what));
    box.appendChild(kv('为什么重要', e.why));
    box.appendChild(list('◆', '核心规则', e.rules));
    box.appendChild(list('◇', '使用条件 / 识别条件', e.conditions));
    box.appendChild(kv('结构公式 / 解题步骤', e.formula));
    box.appendChild(list('✔', '正例', e.positives));
    box.appendChild(list('✘', '反例', e.negatives));
    box.appendChild(list('✎', '典型错误（错误 → 改正）', e.typicalErrors));

    /* 例句 */
    if ((e.examples || []).length) {
      box.appendChild(h('div', { style: { marginBottom: '10px' } }, [
        h('div', { style: { fontSize: '12px', fontWeight: '600', color: 'var(--text-2)', marginBottom: '4px' } }, '❝ 例句与句子分析'),
        h('div', (e.examples || []).map(function (x) {
          return h('div', { style: { borderLeft: '2px solid var(--border)', paddingLeft: '9px', marginBottom: '7px' } }, [
            h('div', { style: { fontSize: '13px', fontStyle: 'italic' }, text: x.en }),
            h('div', { style: { fontSize: '12.5px', color: 'var(--text-2)' }, text: x.zh }),
            h('div', { style: { fontSize: '12px', color: 'var(--text-3)' }, text: '分析：' + x.analysis })
          ]);
        }))
      ]));
    }

    box.appendChild(list('◎', '高考常见考法', e.examHow));
    box.appendChild(list('⚠', '高考常见陷阱', e.examTraps));
    box.appendChild(list('!', '易错点', e.pitfalls));
    if ((e.vsSimilar || []).length) {
      box.appendChild(h('div', { style: { marginBottom: '10px' } }, [
        h('div', { style: { fontSize: '12px', fontWeight: '600', color: 'var(--text-2)', marginBottom: '3px' } }, '⇄ 与相似知识点的区别'),
        h('div', (e.vsSimilar || []).map(function (v) {
          return h('div', { style: { fontSize: '12.5px', marginBottom: '3px' } }, [
            h('b', { text: v.name + '：' }), v.diff
          ]);
        }))
      ]));
    }
    box.appendChild(list('▶', '训练题', e.trainItems));
    box.appendChild(list('✓', '检测题', e.testItems));
    box.appendChild(kv('掌握标准', e.mastery));
    box.appendChild(kv('复习规则', e.reviewRule));

    /* 写作三级进阶 */
    if (e.tiers) {
      box.appendChild(h('div', { style: { marginBottom: '10px' } }, [
        h('div', { style: { fontSize: '12px', fontWeight: '600', color: 'var(--text-2)', marginBottom: '4px' } }, '↗ 三级进阶（基础 → 合格 → 优秀）'),
        ['basic', 'qualified', 'excellent'].map(function (lv) {
          var name = { basic: '基础', qualified: '合格', excellent: '优秀' }[lv];
          var cls = { basic: '', qualified: 'info', excellent: 'ok' }[lv];
          return h('div', { style: { marginBottom: '5px' } }, [
            UI.badge(name, cls),
            h('div', { style: { fontSize: '12.5px', marginTop: '2px' } },
              (e.tiers[lv] || []).map(function (t) { return h('div', { text: '· ' + t }); }))
          ]);
        })
      ]));
    }

    /* 词汇专属字段 */
    if (e.kb === 'vocabulary') {
      box.appendChild(h('div', { style: { marginTop: '4px', paddingTop: '10px', borderTop: '1px solid var(--border)' } }, [
        h('div', { style: { fontSize: '12px', fontWeight: '600', color: 'var(--text-2)', marginBottom: '4px' } }, '词汇卡片'),
        h('div.grid.g2', [
          h('div', [
            kv('单词', e.word), kv('词性', e.pos), kv('音标', e.phonetic),
            kv('核心释义', e.meaningCn), kv('英文释义', e.meaningEn),
            kv('高考常见释义', e.examMeaning), kv('熟词生义', e.unfamiliarMeaning),
            kv('词形变化', e.forms), kv('难度', e.difficulty), kv('主题', e.theme),
            kv('出现频率', e.frequency || '（无可靠数据，留空）')
          ]),
          h('div', [
            list('·', '常见搭配', e.collocations), list('·', '固定短语', e.phrases),
            list('·', '派生词', e.derivatives), list('·', '同义词', e.synonyms),
            list('·', '反义词', e.antonyms), list('·', '高考语境', e.contexts),
            list('·', '易混淆词', e.confusables)
          ])
        ])
      ]));
    }

    /* 操作 */
    box.appendChild(h('div.btn-row', { style: { marginTop: '12px', borderTop: '1px solid var(--border)', paddingTop: '10px' } }, [
      global.CourseContent && CourseContent.lesson(e.id) ? h('button.btn.primary',{text:'学习这一课',onclick:function(){UI.closeModal();if(global.Subjects)Subjects.select('english');CourseUI.open('K:'+e.id);}}) : null,
      h('button.btn.sm.primary', { text: '＋ 加入复习队列', onclick: function () {
        var r = Engine.kbToReview(e.id);
        UI.toast(r ? '已加入复习队列' : '该知识点已在队列中');
        global.App.rerender();
      } }),
      h('button.btn.sm', { text: '＋ 记录一道错题', onclick: function () {
        Pages.wrong.openForm(null, Engine.todayNum(), e.module, e.id);
      } }),
      h('button.btn.sm', { text: '复制这张卡片', onclick: function () {
        UI.copy(cardToText(e), '卡片已复制');
      } })
    ]));
    if (!opts.noWrap) return box;
    return box;
  }

  /** 卡片转纯文本（便于复制给 AI） */
  function cardToText(e) {
    var L = ['# ' + e.id + '　' + e.nameCn + (e.nameEn ? '（' + e.nameEn + '）' : ''),
             '模块：' + e.module + '　层级：' + (LEVEL_NAME[e.level] || e.level) + '　重要度：' + (IMP_NAME[e.importance] || e.importance),
             '绑定：skill ' + (e.skillIds || []).join(',') + '　unit ' + (e.unitIds || []).join(','), ''];
    function sec(t, v) {
      if (Array.isArray(v)) { if (v.length) L.push('## ' + t, v.map(function (x) { return '- ' + (x.en ? x.en + ' / ' + x.zh + '（' + x.analysis + '）' : (x.name ? x.name + '：' + x.diff : x)); }).join('\n'), ''); }
      else if (v) { L.push('## ' + t, String(v), ''); }
    }
    sec('是什么', e.what); sec('为什么重要', e.why);
    sec('核心规则', e.rules); sec('使用条件', e.conditions);
    sec('结构公式', e.formula); sec('正例', e.positives); sec('反例', e.negatives);
    sec('例句', e.examples); sec('高考常见考法', e.examHow); sec('高考常见陷阱', e.examTraps);
    sec('易错点', e.pitfalls); sec('与相似知识点的区别', e.vsSimilar);
    sec('典型错误', e.typicalErrors); sec('训练题', e.trainItems); sec('检测题', e.testItems);
    sec('掌握标准', e.mastery); sec('复习规则', e.reviewRule);
    return L.join('\n');
  }

  function openCard(id) {
    var e = Engine.kbGet(id);
    if (!e) return;
    UI.modal(e.id + '　' + e.nameCn, card(e, { noWrap: false }));
  }

  /* ======================================================================
     Knowledge Base 页
     ====================================================================== */
  Pages.kb = {
    title: 'Knowledge Base',
    sub: function () {
      var c = Engine.kbCoverage();
      return '知识库 ' + c.version + ' · ' + c.total + ' 张知识卡片 · Knowledge Map 覆盖 ' +
        c.skillCoverage.covered + '/' + c.skillCoverage.total;
    },
    render: function () {
      var wrap = h('div.grid');
      var cov = Engine.kbCoverage();
      var counts = Engine.kbStateCounts();

      /* 概览 */
      wrap.appendChild(UI.card('知识库概览', 'Knowledge Map 是索引，Knowledge Base 是可教学的知识卡片',
        h('div', [
          h('div.grid.g4', [
            UI.kpi('知识卡片', cov.total + ' 张', cov.version),
            UI.kpi('Map 覆盖率', cov.skillCoverage.covered + '/' + cov.skillCoverage.total,
              cov.skillCoverage.missing && cov.skillCoverage.missing.length ? '有缺口' : '全覆盖',
              (cov.skillCoverage.missing || []).length ? 'warn' : 'ok'),
            UI.kpi('已掌握', (counts.MASTERED || 0) + ' 张', '状态 MASTERED', 'ok'),
            UI.kpi('薄弱 / 强化', ((counts.WEAK || 0) + (counts.REINFORCEMENT || 0)) + ' 张',
              '需优先处理', ((counts.WEAK || 0) + (counts.REINFORCEMENT || 0)) > 0 ? 'bad' : '')
          ]),
          h('div', { style: { marginTop: '12px' } }, h('div.hint', {
            text: '每张卡片包含：是什么 / 为什么重要 / 核心规则 / 使用条件 / 结构公式 / 正例 / 反例 / 例句与句子分析 / ' +
                  '高考常见考法 / 常见陷阱 / 易错点 / 与相似知识点的区别 / 典型错误 / 训练题 / 检测题 / 掌握标准 / 复习规则，' +
                  '并通过 Knowledge ID 与 Knowledge Map、Master Plan、Daily Plan、错题、复习队列、测试系统关联。'
          }))
        ])));

      /* 模块入口 */
      wrap.appendChild(UI.card('按模块浏览', '每个模块的知识点数量与掌握分布',
        h('div.grid.g4', COURSE.modules.map(function (m) {
          var n = (cov.modules[m.id] || {}).entries || 0;
          var mod = Engine.kbByModule(m.id);
          var mastered = mod.filter(function (e) { return Engine.kbState(e.id).state === 'MASTERED'; }).length;
          return h('div.card', { style: { cursor: 'pointer', padding: '12px' }, onclick: function () {
            filter.module = m.id; filter.kb = ''; filter.q = ''; global.App.rerender();
          } }, [
            h('div.inline', [h('span', { style: { color: m.color, fontWeight: '700' }, text: m.id }),
                             h('b', { text: m.nameCn })]),
            h('div', { style: { fontSize: '20px', fontWeight: '700', marginTop: '4px' }, text: n + ' 张' }),
            h('div.hint', { text: '已掌握 ' + mastered + ' / ' + n })
          ]);
        }))));

      /* 筛选 */
      var kbOpts = [{ value: '', label: '全部类型' }].concat(
        Object.keys(cov.modules).sort().map(function (mid) {
          return { value: (COURSE.modules.filter(function (m) { return m.id === mid; })[0] || {}).id || mid,
                   label: mid };
        }));
      wrap.appendChild(UI.card('检索与筛选', '按名称、释义、例句、规则全文搜索', h('div', [
        h('div.grid.g4', [
          UI.field('关键字', UI.input(filter.q, { placeholder: '如 非谓语 / 分词 / reserved / 完形',
            oninput: function () { filter.q = this.value; global.App.rerender(); } })),
          UI.field('模块', UI.select([{ value: '', label: '全部模块' }].concat(
            COURSE.modules.map(function (m) { return { value: m.id, label: m.id + ' ' + m.nameCn }; })),
            filter.module, { onchange: function () { filter.module = this.value; global.App.rerender(); } })),
          UI.field('层级', UI.select([{ value: '', label: '全部层级' }].concat([1, 2, 3, 4].map(function (n) {
            return { value: n, label: LEVEL_NAME[n] + '（L' + n + '）' };
          })), filter.level,
            { onchange: function () { filter.level = this.value; global.App.rerender(); } })),
          UI.field('重要度', UI.select([{ value: '', label: '全部' },
            { value: 'must', label: '★★★ 必备' }, { value: 'high', label: '★★ 常考' },
            { value: 'normal', label: '★ 低频' }], filter.importance,
            { onchange: function () { filter.importance = this.value; global.App.rerender(); } }))
        ]),
        h('div.grid.g2', [
          UI.field('掌握状态', UI.select([{ value: '', label: '全部状态' }].concat(
            COURSE.masteryStates.map(function (m) { return { value: m.id, label: m.nameCn }; })), filter.state,
            { onchange: function () { filter.state = this.value; global.App.rerender(); } })),
          UI.field('按 Unit 过滤（Master Plan 绑定）', UI.select(
            [{ value: '', label: '全部 Unit' }].concat(COURSE.units.map(function (u) {
              return { value: u.id, label: u.id + ' ' + u.nameCn }; })), filter.unit,
            { onchange: function () { filter.unit = this.value; global.App.rerender(); } }))
        ]),
        h('div.btn-row', [
          h('button.btn.sm', { text: '清空筛选', onclick: function () {
            Object.keys(filter).forEach(function (k) { filter[k] = ''; }); global.App.rerender();
          } }),
          h('button.btn.sm', { text: '只看薄弱/强化', onclick: function () {
            filter.state = 'WEAK'; global.App.rerender();
          } })
        ])
      ])));

      /* 结果 */
      var rows = Engine.kbSearch(filter.q, {
        module: filter.module, level: filter.level, importance: filter.importance
      }).filter(function (e) {
        if (filter.state && Engine.kbState(e.id).state !== filter.state) return false;
        if (filter.unit && (e.unitIds || []).indexOf(filter.unit) < 0) return false;
        return true;
      });

      var listBox = h('div');
      if (!rows.length) {
        listBox.appendChild(UI.empty('◈', '没有匹配的知识点', '调整筛选条件，或清空筛选查看全部 ' + cov.total + ' 张卡片。'));
      } else {
        rows.slice(0, 60).forEach(function (e) {
          var st = Engine.kbState(e.id);
          listBox.appendChild(h('div', {
            style: { borderBottom: '1px solid var(--border)', padding: '9px 0', cursor: 'pointer' },
            onclick: function () { openCard(e.id); }
          }, [
            h('div.inline', [
              UI.badge(e.id, 'accent'),
              h('b', { style: { fontSize: '13.5px' }, text: e.nameCn }),
              UI.badge(LEVEL_NAME[e.level] || '', ''),
              UI.badge(IMP_NAME[e.importance] || '', e.importance === 'must' ? 'warn' : ''),
              h('span.st-' + st.state, { style: { fontSize: '11.5px' }, text: st.state }),
              h('span', { style: { flex: '1' } }),
              h('span.hint', { text: 'skill ' + (e.skillIds || []).join(',') + ' · unit ' + (e.unitIds || []).join(',') })
            ]),
            h('div', { style: { fontSize: '12.5px', color: 'var(--text-2)', marginTop: '3px' },
              text: (e.what || '').slice(0, 110) + ((e.what || '').length > 110 ? '…' : '') })
          ]));
        });
        if (rows.length > 60) {
          listBox.appendChild(h('div.hint', { style: { marginTop: '8px' },
            text: '共 ' + rows.length + ' 条，已显示前 60 条，请继续缩小筛选范围。' }));
        }
      }
      wrap.appendChild(UI.card('知识卡片列表', rows.length + ' 条 · 点击查看完整卡片', listBox));
      return wrap;
    }
  };

  Pages.kb.card = card;
  Pages.kb.openCard = openCard;
  Pages.kb.cardToText = cardToText;
})(window);
