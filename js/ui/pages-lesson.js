/* ==========================================================================
   pages-lesson.js — Lesson View（每日课程学习页）
   只增强展示，不重做 UI：复用现有 dom.js 组件与样式。
   顶部：Task Name / Knowledge ID / Estimated Time / Progress
   下面：Lesson Step 列表 + 当前 step 的内容与练习（含即时反馈）
   ========================================================================== */
(function (global) {
  'use strict';
  var Pages = global.Pages = global.Pages || {};
  var h = UI.h;

  /* 当前选中的任务：每次读取都取全局值，保证 Today 页等外部设置也能生效 */
  function CUR() { return global.__lessonCur || (global.__lessonCur = { day: null, taskId: '', stepId: '' }); }

  function dayNum() {
    var n = global.__lessonDay || Engine.todayNum();
    return Engine.clampDay(n);
  }

  /* ---------- content 渲染 ---------- */
  function renderSection(sec) {
    if (!sec) return null;
    if (sec.type === 'text') {
      return h('div', { style: { marginBottom: '12px' } }, [
        sec.title ? h('div', { style: { fontWeight: '600', fontSize: '13.5px', marginBottom: '4px' }, text: sec.title }) : null,
        h('div', { style: { fontSize: '13.5px', lineHeight: '1.85', whiteSpace: 'pre-wrap' }, text: sec.body })
      ]);
    }
    if (sec.type === 'list') {
      if (!sec.items || !sec.items.length) return null;
      return h('div', { style: { marginBottom: '12px' } }, [
        sec.title ? h('div', { style: { fontWeight: '600', fontSize: '13.5px', marginBottom: '4px' }, text: sec.title }) : null,
        h('div', sec.items.map(function (t, i) {
          return h('div', { style: { fontSize: '13.5px', lineHeight: '1.8', paddingLeft: '18px', textIndent: '-18px' } },
            [h('span', { style: { color: 'var(--accent)', marginRight: '6px' }, text: (i + 1) + '.' }), String(t)]);
        }))
      ]);
    }
    if (sec.type === 'formula') {
      if (!sec.text) return null;
      return h('div', {
        style: { marginBottom: '12px', padding: '10px 12px', background: 'var(--accent-soft)',
                 borderLeft: '3px solid var(--accent)', borderRadius: '6px',
                 fontSize: '13.5px', fontWeight: '600' }
      }, [h('span', { style: { color: 'var(--text-3)', fontWeight: '400', marginRight: '6px' }, text: '结构公式：' }), sec.text]);
    }
    if (sec.type === 'example') {
      return h('div', { style: { marginBottom: '12px', paddingLeft: '10px', borderLeft: '2px solid var(--border)' } }, [
        h('div', { style: { fontSize: '14px', fontStyle: 'italic', lineHeight: '1.7' }, text: sec.en }),
        sec.zh ? h('div', { style: { fontSize: '13px', color: 'var(--text-2)', marginTop: '2px' }, text: sec.zh }) : null,
        sec.analysis ? h('div', { style: { fontSize: '12.5px', color: 'var(--text-3)', marginTop: '3px', whiteSpace: 'pre-wrap' }, text: '结构分析：' + sec.analysis }) : null
      ]);
    }
    if (sec.type === 'contrast') {
      if (!sec.rows || !sec.rows.length) return null;
      return h('div', { style: { marginBottom: '12px' } }, [
        h('div', { style: { fontWeight: '600', fontSize: '13.5px', marginBottom: '4px' }, text: '对比辨析' }),
        h('div', sec.rows.map(function (r) {
          return h('div', { style: { fontSize: '13px', marginBottom: '5px', lineHeight: '1.75' } },
            [h('b', { text: r.name + '：' }), r.diff]);
        }))
      ]);
    }
    if (sec.type === 'table') {
      if (!sec.cols || !sec.rows) return null;
      return h('div', { style: { marginBottom: '12px' } }, [
        sec.title ? h('div', { style: { fontWeight: '600', fontSize: '13.5px', marginBottom: '4px' }, text: sec.title }) : null,
        UI.table(sec.cols, sec.rows)
      ]);
    }
    if (sec.type === 'note') {
      var cls = sec.kind === 'ok' ? 'ok' : (sec.kind === 'warn' ? 'warn' : 'info');
      return h('div', { style: { marginBottom: '12px' } }, [
        h('div', { style: { fontSize: '12.5px', lineHeight: '1.8' } }, [UI.badge(sec.kind === 'ok' ? '正常' : (sec.kind === 'warn' ? '注意' : '说明'), cls), ' ' + sec.text])
      ]);
    }
    if (sec.type === 'gap') {
      return h('div', {
        style: { marginBottom: '12px', padding: '10px 12px', background: 'var(--warn-soft)',
                 border: '1px dashed var(--warn)', borderRadius: '6px' }
      }, [
        h('div', { style: { fontSize: '12px', fontWeight: '700', color: 'var(--warn)', marginBottom: '3px' },
          text: '材料说明 · ' + sec.mode }),
        h('div', { style: { fontSize: '12.5px', lineHeight: '1.8' }, text: sec.text })
      ]);
    }
    if (sec.type === 'passage') {
      return h('div', { style: { marginBottom: '12px' } }, [
        h('div', { style: { fontWeight: '600', fontSize: '13.5px', marginBottom: '4px' } }, [
          sec.title || '阅读文章',
          sec.source ? h('span.hint', { style: { marginLeft: '8px', fontWeight: '400' }, text: '来源：' + sec.source }) : null
        ]),
        h('div', {
          style: { fontSize: '13.5px', lineHeight: '1.95', whiteSpace: 'pre-wrap', padding: '12px 14px',
                   background: 'var(--surface-2)', borderRadius: '7px', border: '1px solid var(--border)' }
        }, [sec.body || ''])
      ]);
    }
    if (sec.type === 'rubric') {
      if (!sec.items || !sec.items.length) return null;
      return h('div', { style: { marginBottom: '12px', padding: '10px 12px', background: 'var(--ok-soft)',
                                 borderRadius: '7px', border: '1px solid var(--border)' } }, [
        h('div', { style: { fontWeight: '600', fontSize: '13px', marginBottom: '4px' }, text: sec.title || '评价维度 / 自评标准' }),
        h('div', sec.items.map(function (t, i) {
          return h('div', { style: { fontSize: '13px', lineHeight: '1.8', paddingLeft: '18px', textIndent: '-18px' } },
            [h('span', { style: { color: 'var(--ok)', marginRight: '6px' }, text: '✓' }), String(t)]);
        }))
      ]);
    }
    if (sec.type === 'passage') {
      return h('div', { style: { marginBottom: '12px' } }, [
        h('div', { style: { fontWeight: '600', fontSize: '13.5px', marginBottom: '4px' } }, [
          sec.title || '阅读文章',
          sec.source ? h('span.hint', { style: { marginLeft: '8px', fontWeight: '400' }, text: '来源：' + sec.source }) : null
        ]),
        h('div', {
          style: { fontSize: '13.5px', lineHeight: '1.95', whiteSpace: 'pre-wrap', padding: '12px 14px',
                   background: 'var(--surface-2)', borderRadius: '7px', border: '1px solid var(--border)' }
        }, [sec.body || ''])
      ]);
    }
    if (sec.type === 'rubric') {
      if (!sec.items || !sec.items.length) return null;
      return h('div', { style: { marginBottom: '12px', padding: '10px 12px', background: 'var(--ok-soft)',
                                 borderRadius: '7px', border: '1px solid var(--border)' } }, [
        h('div', { style: { fontWeight: '600', fontSize: '13px', marginBottom: '4px' }, text: sec.title || '评价维度 / 自评标准' }),
        h('div', sec.items.map(function (t, i) {
          return h('div', { style: { fontSize: '13px', lineHeight: '1.8', paddingLeft: '18px', textIndent: '-18px' } },
            [h('span', { style: { color: 'var(--ok)', marginRight: '6px' }, text: '✓' }), String(t)]);
        }))
      ]);
    }
    return null;
  }

  /** 自由输入区（反思 / 改写 / 翻译 / 写作 / 词表登记），内容写入 step.response.__note */
  function renderFreeInput(day, task, st) {
    var gaps = (st.content || []).filter(function (s) { return s.type === 'gap'; });
    if (!gaps.length) return null;
    var boxes = gaps.map(function (g, gi) {
      var key = '__note' + gi;
      var ta = h('textarea', { rows: 4, placeholder: '在这里填写…' });
      ta.value = (st.response && st.response[key] && st.response[key].value) || '';
      ta.addEventListener('change', function () {
        st.response = st.response || {};
        st.response[key] = { value: ta.value, at: new Date().toISOString() };
        Store.save();
      });
      return h('div', { style: { marginTop: '8px' } }, [
        h('div', { style: { fontSize: '12px', color: 'var(--text-3)', marginBottom: '3px' }, text: g.mode }),
        ta
      ]);
    });
    return h('div', [
      h('div', { style: { fontWeight: '600', fontSize: '13px', marginTop: '6px' }, text: '填写区' })
    ].concat(boxes));
  }

  /* ---------- 题目渲染（§6 Instruction / Material / Interaction / Feedback） ---------- */
  function renderQuestion(day, task, st, q) {
    var resp = (st.response && st.response[q.id]) || null;

    if (q.type === 'reading_log') {
      return renderReadingLog(day, task, st, q);
    }

    var box = h('div', { 'data-question-id': q.id, style: { borderBottom: '1px solid var(--border)', padding: '10px 0' } }, [
      h('div', { style: { fontSize: '13.5px', whiteSpace: 'pre-wrap', marginBottom: '7px' }, text: q.prompt })
    ]);

    var feedback = h('div', { style: { marginTop: '7px' } });

    function showFeedback(correct, explain, answer) {
      UI.clear(feedback);
      if (correct === true) {
        feedback.appendChild(h('div', { style: { fontSize: '12.5px' } }, [UI.badge('正确', 'ok')]));
      } else if (correct === false) {
        feedback.appendChild(h('div', { style: { fontSize: '12.5px' } }, [
          UI.badge('错误', 'bad'),
          h('div', { style: { marginTop: '4px' } }, [h('b', { text: '正确答案：' }), String(answer || '')]),
          h('div', { style: { marginTop: '2px', color: 'var(--warn)' }, text: '已写入错题本与复习队列（' + (q.error_code || '') + '）' })
        ]));
      }
      if (explain) {
        feedback.appendChild(h('div', { style: { fontSize: '12.5px', whiteSpace: 'pre-wrap', marginTop: '5px',
          padding: '7px 9px', background: 'var(--surface-2)', borderRadius: '6px', lineHeight: '1.8' }, text: '解析：' + explain }));
      }
      feedback.appendChild(h('div', { style: { fontSize: '11.5px', color: 'var(--text-3)', marginTop: '4px' },
        text: '来源：' + (q.source || '') + '　知识点：' + (q.knowledge_id || '') }));
    }

    if (q.type === 'mcq') {
      var opts = h('div');
      (q.options || []).forEach(function (o, oi) {
        var id = q.id + '_' + oi;
        var radio = h('input', { type: 'radio', name: q.id, id: id, value: o });
        if (resp && resp.value === o) radio.checked = true;
        var label = h('label', { for: id, style: { display: 'flex', gap: '7px', alignItems: 'flex-start',
          fontSize: '13px', padding: '5px 7px', borderRadius: '6px', cursor: 'pointer' } },
          [radio, h('span', { text: o })]);
        if (resp && resp.graded) {
          if (o === q.answer) label.style.background = 'var(--ok-soft)';
          else if (resp.value === o) label.style.background = 'var(--bad-soft)';
        }
        opts.appendChild(label);
      });
      box.appendChild(opts);
      box.appendChild(h('div.btn-row', [
        h('button.btn.sm.primary', { text: resp && resp.graded ? '已提交' : '提交答案', disabled: !!(resp && resp.graded), onclick: function () {
          var sel = box.querySelector('input[type=radio]:checked');
          if (!sel) { UI.toast('请先选择一个选项'); return; }
          var r = Lesson.submitAnswer(day, task.task_id, st.step_id, q.id, sel.value);
          if (r.ok) { showFeedback(r.correct, r.explain, r.answer); global.App.rerender(); }
        } })
      ]));
    } else if (q.type === 'fill') {
      var inp = h('input', { type: 'text', placeholder: '填写答案' });
      if (resp) inp.value = resp.value || '';
      if (resp && resp.graded) inp.disabled = true;
      box.appendChild(inp);
      box.appendChild(h('div.btn-row', { style: { marginTop: '6px' } }, [
        h('button.btn.sm.primary', { text: resp && resp.graded ? '已提交' : '提交答案', disabled: !!(resp && resp.graded), onclick: function () {
          if (!inp.value.trim()) { UI.toast('请先填写答案'); return; }
          var r = Lesson.submitAnswer(day, task.task_id, st.step_id, q.id, inp.value);
          if (r.ok) { showFeedback(r.correct, r.explain, r.answer); global.App.rerender(); }
        } })
      ]));
    } else if (q.type === 'open') {
      var ta = h('textarea', { rows: 5, placeholder: '在这里作答（写作 / 翻译 / 简答）' });
      if (resp) ta.value = resp.value || '';
      if (resp && resp.graded) ta.disabled = true;
      box.appendChild(ta);
      box.appendChild(h('div.btn-row', { style: { marginTop: '6px' } }, [
        h('button.btn.sm', { text: '对照参考答案与评价维度自评', onclick: function () {
          var fb = h('div', { style: { marginTop: '8px', fontSize: '12.5px', lineHeight: '1.85' } }, [
            h('div', [UI.badge('参考答案', 'info'), '（开放题不自动判错，只看是否达到评价维度）']),
            h('div', { style: { padding: '8px 10px', background: 'var(--surface-2)', borderRadius: '6px', marginTop: '4px' } },
              [String(q.answer || '')]),
            h('div', { style: { marginTop: '6px' } }, [h('b', { text: '评价维度' })]),
            h('div', (q.rubric || []).map(function (r) {
              return h('div', { text: '· ' + r });
            })),
            h('div', { style: { marginTop: '8px' } }, [
              h('span.hint', { text: '自评：' }),
              h('button.btn.sm', { text: '达到', onclick: function () {
                Lesson.submitAnswer(day, task.task_id, st.step_id, q.id, ta.value || '（已作答）');
                UI.toast('已记录为达到'); global.App.rerender();
              } }),
              h('button.btn.sm.danger', { text: '未达到', onclick: function () {
                var stq = Lesson.getStep(day, task.task_id, st.step_id);
                stq.response = stq.response || {};
                stq.response[q.id] = { value: ta.value || '', correct: null, selfCheck: 'not_yet', at: new Date().toISOString(), graded: false };
                Store.save(true); UI.toast('已记录为未达到，稍后重练'); global.App.rerender();
              } })
            ])
          ]);
          box.appendChild(fb);
        } })
      ]));
    } else if (q.type === 'open') {
      var ta = h('textarea', { rows: 5, placeholder: '在这里作答（写作 / 翻译 / 简答）' });
      if (resp) ta.value = resp.value || '';
      if (resp && resp.graded) ta.disabled = true;
      box.appendChild(ta);
      box.appendChild(h('div.btn-row', { style: { marginTop: '6px' } }, [
        h('button.btn.sm', { text: '对照参考答案与评价维度自评', onclick: function () {
          var fb = h('div', { style: { marginTop: '8px', fontSize: '12.5px', lineHeight: '1.85' } }, [
            h('div', [UI.badge('参考答案', 'info'), '（开放题不自动判错，只看是否达到评价维度）']),
            h('div', { style: { padding: '8px 10px', background: 'var(--surface-2)', borderRadius: '6px', marginTop: '4px' } },
              [String(q.answer || '')]),
            h('div', { style: { marginTop: '6px' } }, [h('b', { text: '评价维度' })]),
            h('div', (q.rubric || []).map(function (r) {
              return h('div', { text: '· ' + r });
            })),
            h('div', { style: { marginTop: '8px' } }, [
              h('span.hint', { text: '自评：' }),
              h('button.btn.sm', { text: '达到', onclick: function () {
                Lesson.submitAnswer(day, task.task_id, st.step_id, q.id, ta.value || '（已作答）');
                UI.toast('已记录为达到'); global.App.rerender();
              } }),
              h('button.btn.sm.danger', { text: '未达到', onclick: function () {
                var stq = Lesson.getStep(day, task.task_id, st.step_id);
                stq.response = stq.response || {};
                stq.response[q.id] = { value: ta.value || '', correct: null, selfCheck: 'not_yet', at: new Date().toISOString(), graded: false };
                Store.save(true); UI.toast('已记录为未达到，稍后重练'); global.App.rerender();
              } })
            ])
          ]);
          box.appendChild(fb);
        } })
      ]));
    } else {
      // 其他类型（如自评）：bypass 判定
      box.appendChild(h('div.btn-row', [
        h('button.btn.sm', { text: '标记已思考', onclick: function () {
          Lesson.submitAnswer(day, task.task_id, st.step_id, q.id, '—');
          UI.toast('已记录'); global.App.rerender();
        } })
      ]));
    }

    if (resp && resp.graded) showFeedback(resp.correct, q.explain, q.answer);
    box.appendChild(feedback);
    return box;
  }

  /* ---------- 阅读登记表（§5C + §12：逐题登记 → 错题回流） ---------- */
  var READING_ERRORS = [
    ['KNOWLEDGE_GAP', '知识空白'], ['RULE_CONFUSION', '规则混淆'],
    ['VOCABULARY_UNKNOWN', '词汇不认识'], ['READING_LOGIC', '逻辑理解偏差'],
    ['CARELESSNESS', '粗心'], ['TIME_PRESSURE', '时间压力']
  ];
  function renderReadingLog(day, task, st, q) {
    var saved = (st.response && st.response[q.id] && st.response[q.id].rows) || null;
    var rows = saved || [{ no: '', mine: '', key: '', code: 'READING_LOGIC' }];
    var wrap = h('div', { style: { borderBottom: '1px solid var(--border)', padding: '10px 0' } }, [
      h('div', { style: { fontSize: '13.5px', marginBottom: '6px' }, text: q.prompt }),
      h('div', { style: { fontSize: '12px', color: 'var(--text-3)', marginBottom: '8px' },
        text: '材料来自你自己的试卷（系统不编造真题）。我的答案与正确答案不一致时，提交后会生成错题记录。' })
    ]);
    var body = h('div');
    function draw() {
      UI.clear(body);
      rows.forEach(function (r, i) {
        var no = h('input', { type: 'text', placeholder: '题号', value: r.no, style: { width: '72px' } });
        var mine = h('input', { type: 'text', placeholder: '我的答案', value: r.mine });
        var key = h('input', { type: 'text', placeholder: '正确答案', value: r.key });
        var code = UI.select(READING_ERRORS.map(function (x) { return { value: x[0], label: x[1] }; }), r.code);
        function sync() { r.no = no.value; r.mine = mine.value; r.key = key.value; r.code = code.value; }
        [no, mine, key].forEach(function (el) { el.addEventListener('input', sync); });
        code.addEventListener('change', sync);
        body.appendChild(h('div.inline', { style: { gap: '6px', marginBottom: '6px' } }, [no, mine, key, code,
          h('button.btn.sm.danger', { text: '删除', onclick: function () { rows.splice(i, 1); if (!rows.length) rows.push({ no: '', mine: '', key: '', code: 'READING_LOGIC' }); syncAll(); draw(); } })
        ]));
      });
      body.appendChild(h('div.btn-row', [
        h('button.btn.sm', { text: '＋ 加一行', onclick: function () { syncAll(); rows.push({ no: '', mine: '', key: '', code: 'READING_LOGIC' }); draw(); } }),
        h('button.btn.sm.primary', { text: '提交登记', onclick: function () {
          syncAll();
          st.response = st.response || {};
          st.response[q.id] = { rows: rows.slice(), at: new Date().toISOString() };
          var created = 0, graded = 0, right = 0;
          rows.forEach(function (r) {
            if (!r.no && !r.mine && !r.key) return;
            if (!r.mine || !r.key) return;
            graded++;
            var ok = String(r.mine).trim().toLowerCase() === String(r.key).trim().toLowerCase();
            if (ok) right++;
            else {
              var e = Engine.kbGet(task.knowledge_ids[0]);
              Engine.addWrong({
                module: e ? e.module : 'C', errorType: (Lesson.ERROR_CODES.indexOf(r.code) >= 0 ? ({ KNOWLEDGE_GAP: 'Grammar', RULE_CONFUSION: 'Logic', VOCABULARY_UNKNOWN: 'Vocabulary', READING_LOGIC: 'Reading', CARELESSNESS: 'Carelessness', TIME_PRESSURE: 'TimeManagement' })[r.code] : 'Reading'),
                errorCode: r.code, kbId: task.knowledge_ids[0] || '', knowledgePoint: e ? e.nameCn : '',
                questionText: '阅读题 ' + r.no, myAnswer: r.mine, correctAnswer: r.key,
                reason: '阅读登记：' + r.code, source: 'Daily Lesson D' + day + ' ' + task.task_id
              });
              created++;
            }
          });
          Store.save();
          UI.toast('已登记 ' + graded + ' 题，答对 ' + right + ' 题，生成错题 ' + created + ' 条');
          global.App.rerender();
        } })
      ]));
    }
    function syncAll() { /* 输入已在 sync 中实时写入 rows */ }
    draw();
    wrap.appendChild(body);
    return wrap;
  }

  /* ---------- Step 面板 ---------- */
  function renderStepPanel(day, task, st) {
    var panel = h('div.card');
    panel.appendChild(h('div.card-head', [
      h('h2', { text: st.title }),
      UI.badge('预计 ' + st.estimated_minutes + ' 分钟', ''),
      st.tier === 'optional' ? UI.badge('拓展（时间紧可跳过）', '') : UI.badge('必做', 'accent'),
      UI.badge(st.completion_condition === 'all_questions_answered' ? '需答完全部题目' : (st.completion_condition === 'self_check' ? '需自评确认' : '阅读即可'), ''),
      h('span', { style: { flex: '1' } }),
      st.status === Lesson.STEP_STATUS.COMPLETED ? UI.badge('已完成', 'ok') : null
    ]));
    if (st.instruction) {
      panel.appendChild(h('div', {
        style: { fontSize: '13px', marginBottom: '10px', padding: '8px 10px', background: 'var(--surface-2)', borderRadius: '6px' }
      }, [h('b', { text: '现在做什么：' }), st.instruction]));
    }
    // 材料
    (st.content || []).forEach(function (sec) { var n = renderSection(sec); if (n) panel.appendChild(n); });
    // 练习
    if ((st.questions || []).length) {
      panel.appendChild(h('div', { style: { marginTop: '6px' } }, [
        h('div', { style: { fontWeight: '600', fontSize: '13.5px', marginBottom: '4px' },
          text: '练习（' + st.questions.length + ' 题，每题都有答案与解析）' })
      ].concat(st.questions.map(function (q) { return renderQuestion(day, task, st, q); }))));
    }
    // 自由输入
    var free = renderFreeInput(day, task, st);
    if (free) panel.appendChild(free);
    // 完成本步
    panel.appendChild(h('div.btn-row', { style: { marginTop: '12px', borderTop: '1px solid var(--border)', paddingTop: '10px' } }, [
      h('button.btn.primary', { text: st.status === Lesson.STEP_STATUS.COMPLETED ? '本步已完成' : '完成本步，进入下一步',
        disabled: st.status === Lesson.STEP_STATUS.COMPLETED,
        onclick: function () {
          var r = Lesson.completeStep(day, task.task_id, st.step_id);
          if (!r.ok) { UI.toast(r.reason); return; }
          // 自动进入下一步
          var i = task.steps.indexOf(st);
          if (task.steps[i + 1]) CUR().stepId = task.steps[i + 1].step_id;
          UI.toast('已进入下一步');
          global.App.rerender();
        } }),
      h('button.btn', { text: '跳过本步', onclick: function () {
        var i = task.steps.indexOf(st);
        if (task.steps[i + 1]) { CUR().stepId = task.steps[i + 1].step_id; global.App.rerender(); }
        else UI.toast('已是最后一步');
      } })
    ]));
    return panel;
  }

  /* ---------- 任务列表（左栏） ---------- */
  function renderTaskList(day, lesson) {
    var box = h('div.card');
    box.appendChild(h('div.card-head', [h('h2', { text: '今日课程' }), h('span.hint', { text: lesson.tasks.length + ' 个任务' })]));
    lesson.tasks.forEach(function (t, i) {
      var p = Lesson.progress(day);
      var done = t.steps.filter(function (s) { return s.status === Lesson.STEP_STATUS.COMPLETED; }).length;
      var active = t.task_id === CUR().taskId;
      var row = h('div', {
        style: { padding: '9px 10px', borderRadius: '7px', marginBottom: '6px', cursor: 'pointer',
                 border: '1px solid ' + (active ? 'var(--accent)' : 'var(--border)'),
                 background: active ? 'var(--accent-soft)' : 'var(--surface)' },
        onclick: function () {
          CUR().taskId = t.task_id; CUR().stepId = (t.steps[0] || {}).step_id || '';
          global.App.rerender();
        }
      }, [
        h('div.inline', [
          h('b', { style: { fontSize: '13px' }, text: (i + 1) + '. ' + t.title }),
          UI.badge(t.task_type_cn, ''),
          t.status === 'COMPLETED' ? UI.badge('已完成', 'ok') : (done ? UI.badge(done + '/' + t.steps.length + ' 步', 'warn') : UI.badge('未开始', ''))
        ]),
        h('div', { style: { fontSize: '11.5px', color: 'var(--text-3)', marginTop: '3px' },
          text: 'Knowledge: ' + (t.knowledge_ids.join(', ') || '—') + '　预计 ' + t.estimated_minutes + ' min' })
      ]);
      box.appendChild(row);
    });
    return box;
  }

  /* ======================================================================
     Lesson 页面
     ====================================================================== */
  Pages.lesson = {
    title: 'Daily Lesson',
    sub: function () {
      var d = Engine.day(dayNum());
      return 'Day ' + String(d.day).padStart(3, '0') + ' · ' + d.date + ' ' + d.weekday + ' · ' + d.unitId + ' ' + d.unitName;
    },
    render: function () {
      var day = dayNum();
      var dayObj = Engine.day(day);
      var lesson = Lesson.getLesson(day);
      var wrap = h('div.grid');

      /* 过期 PREPARING 自愈（§6） */
      Lesson.healStalePreparation(day);
      lesson = Lesson.getLesson(day);

      var aiSt = (global.AI && AI.state()) || { available: false, status: null };
      var aiConf = global.AI ? AI.config() : { mode: 'local' };
      var isAI = aiConf.mode === 'ai';
      /* 顶部：模式与状态提示 */
      wrap.appendChild(UI.card('Daily Lesson · ' + (isAI ? 'AI 课程模式' : '本地课程模式'),
        'Master Plan 决定 WHAT · Knowledge Base 提供 SOURCE · Daily Lesson 决定 HOW',
        h('div', [
          h('div.inline', { style: { marginBottom: '6px' } }, [
            UI.badge(isAI ? 'AI 模式' + (aiSt.available && aiSt.status && aiSt.status.configured ? '（已配置）' : '（未就绪）') : '本地生成（离线）',
              isAI ? (aiSt.available && aiSt.status && aiSt.status.configured ? 'ok' : 'warn') : ''),
            UI.badge('本地服务 ' + (aiSt.available ? '可用' : '不可用'), aiSt.available ? 'ok' : 'bad'),
            isAI && aiSt.status && aiSt.status.model ? UI.badge('模型 ' + aiSt.status.model, 'accent') : null,
            UI.badge('生成器 ' + (lesson && lesson.generator ? lesson.generator : Lesson.GENERATOR_ID), 'accent'),
            UI.badge('计划版本 ' + Store.get().meta.planVersion, ''),
            lesson ? UI.badge('课程版本 ' + lesson.lesson_version, '') : null,
            lesson ? UI.badge('状态 ' + Lesson.statusLabel(lesson.status),
              lesson.status === 'COMPLETED' ? 'ok' : (lesson.status === 'PREPARATION_FAILED' ? 'bad' : 'info')) : null
          ]),
          h('div.hint', { text: isAI
            ? (aiSt.available && aiSt.status && aiSt.status.configured
                ? 'AI 模式已就绪：点「准备今日课程」会真实调用你配置的接口。密钥由本地服务保管，前端不接触完整密钥。'
                : 'AI 模式尚未就绪：请到 Settings → AI 课程生成设置 填写接口地址 / 密钥 / 模型并测试连接。')
            : '当前为本地课程模式（离线，零网络请求）。要使用 AI 生成，请在 Settings 切换到「AI 课程」并通过本地服务打开网页。' }),
          h('div.btn-row', { style: { marginTop: '6px' } }, [
            h('button.btn.sm', { text: '设置 AI', onclick: function () { global.App.go('settings', { focus: 'ai' }); } }),
            h('button.btn.sm', { text: '刷新服务状态', onclick: function () {
              AI.refreshStatus().then(function () {
                UI.toast(AI.state().available ? '本地服务可用' : '本地服务不可用');
                if (global.App && typeof App.current === 'function' && App.current() === 'lesson') global.App.rerender();
              });
            } })
          ]),
          h('div.btn-row', { style: { marginTop: '8px' } }, [
            h('button.btn.sm', { text: '切换日期', onclick: function () {
              UI.modal('查看哪一天的课程', h('div', [
                h('div.hint', { style: { marginBottom: '8px' }, text: '默认显示「今天」。可输入任意 Day 号预览该日课程结构。' }),
                UI.field('Day 号（1–' + COURSE.totalDays + '）', UI.input(day, { type: 'number', id: 'lessonDayInput' })),
                h('div.btn-row', [
                  h('button.btn.primary', { text: '确定', onclick: function () {
                    var v = parseInt((document.getElementById('lessonDayInput') || {}).value, 10);
                    if (v) global.__lessonDay = Engine.clampDay(v);
                    CUR().taskId = ''; CUR().stepId = '';
                    UI.closeModal(); global.App.rerender();
                  } }),
                  h('button.btn', { text: '回到今天', onclick: function () {
                    global.__lessonDay = null; CUR().taskId = ''; CUR().stepId = '';
                    UI.closeModal(); global.App.rerender();
                  } })
                ])
              ]), false);
            } }),
            lesson ? h('button.btn.sm', { text: '导出课程 JSON', onclick: function () {
              UI.download('daily-lesson-D' + day + '.json', Lesson.exportLesson(day));
              UI.toast('已导出');
            } }) : null,
            lesson ? h('button.btn.sm', { text: '更多操作：重新准备本课', onclick: function () {
              UI.modal('重新准备本课？', h('div', [
                h('p', { text: '重新生成可能会替换当前课程内容。已有的答题记录与历史版本会保留（课程版本号 +0.1）。' }),
                h('div.btn-row', [
                  h('button.btn.danger', { text: isAI ? '用 AI 重新准备本课' : '用本地模板重新准备', onclick: function () {
                    UI.closeModal();
                    if (isAI) Pages.lesson.runPrepare(day, { force: true, reason: '用户手动重新准备' });
                    else { var r = Lesson.regenerate(day, '用户手动重新准备'); UI.toast(r.ok ? '已重新生成' : ('生成失败：' + r.reason)); global.App.rerender(); }
                  } }),
                  h('button.btn', { text: '取消', onclick: UI.closeModal })
                ])
              ]), false);
            } }) : null
          ])
        ])));

      /* 未准备：显示准备入口（§2） */
      if (!lesson || lesson.status === Lesson.STATUS.NOT_PREPARED) {
        wrap.appendChild(UI.card('今日课程尚未准备', null, h('div', [
          h('div', { style: { fontSize: '13px', marginBottom: '10px' } },
            '点击后系统会：读取当天 Master Plan → 读取 Knowledge Base → 读取你的掌握分与错题 → 检查前置知识 → 生成课程 → 完整性检查 → 保存。'),
          h('div.btn-row', [
            h('button.btn.primary', { text: isAI ? '准备今日课程（调用 AI）' : '准备今日课程（本地生成）', onclick: function () {
              if (isAI) Pages.lesson.runPrepare(day, {});
              else Pages.lesson.runLocal(day);
            } }),
            isAI ? h('button.btn', { text: '改用本地模板生成（离线）', onclick: function () { Pages.lesson.runLocal(day); } }) : null,
            h('button.btn', { text: '设置 AI', onclick: function () { global.App.go('settings', { focus: 'ai' }); } })
          ])
        ])));
        return wrap;
      }

      /* 准备失败：§15 失败恢复 */
      if (lesson.status === Lesson.STATUS.PREPARATION_FAILED) {
        var le = lesson.lastError || null;
        wrap.appendChild(UI.card('课程准备失败', null, h('div', [
          h('div', { style: { fontSize: '13px', color: 'var(--bad)', marginBottom: '8px' }, text: lesson.failureReason || '未知原因' }),
          le && le.hint ? h('div', { style: { padding: '9px 11px', background: 'var(--warn-soft)',
            border: '1px solid var(--warn)', borderRadius: '7px', fontSize: '12.5px',
            lineHeight: '1.8', marginBottom: '10px' } }, [UI.badge('怎么解决', 'warn'), ' ', le.hint]) : null,
          lesson.integrity ? UI.table(['检查项', '结果', '说明'], lesson.integrity.checks.map(function (c) {
            return [c.label, c.pass ? UI.badge('通过', 'ok') : UI.badge('未通过', 'bad'), c.detail];
          })) : null,
          h('div.btn-row', { style: { marginTop: '10px' } }, [
            h('button.btn.primary', { text: isAI ? '重试（调用 AI）' : '重新尝试（本地）', onclick: function () {
              if (isAI) Pages.lesson.runPrepare(day, { force: true, reason: '失败后重试' });
              else { var r = Lesson.prepare(day, { force: true }); UI.toast(r.ok ? '课程已就绪' : ('仍失败：' + r.reason)); global.App.rerender(); }
            } }),
            isAI ? h('button.btn', { text: '改用本地模板（离线）', onclick: function () {
              var r = Lesson.prepare(day, { force: true }); UI.toast(r.ok ? '已用本地模板生成' : ('失败：' + r.reason)); global.App.rerender();
            } }) : null,
            h('button.btn', { text: '查看错误详情', onclick: function () {
              var l2 = Lesson.getLesson(day);
              var e2 = l2 && l2.lastError;
              UI.modal('课程准备失败详情', h('pre.report', { text: JSON.stringify({
                原因: l2 && l2.failureReason,
                错误类型: e2 && e2.kind,
                finish_reason: e2 && e2.finish_reason,
                上游用量: e2 && e2.usage,
                模型返回正文开头: e2 && e2.raw ? e2.raw : '（模型未返回任何正文，通常是被截断或推理耗尽了输出预算）',
                校验错误: (l2 && l2.errors) || [],
                完整性检查: l2 && l2.integrity ? l2.integrity.checks.filter(function (c) { return !c.pass; }) : [],
                批次记录: (l2 && l2.batches) || []
              }, null, 2) }));
            } })
          ])
        ])));
        return wrap;
      }

      /* 进度与前置提示 */
      var p = Lesson.progress(day);
      wrap.appendChild(h('div.grid.g4', [
        UI.kpi('课程进度', p.pct + '%', p.doneSteps + '/' + p.totalSteps + ' 步', p.pct >= 100 ? 'ok' : ''),
        UI.kpi('任务完成', p.doneTasks + '/' + p.totalTasks, '核心 ' + lesson.total_estimated_minutes + ' 分钟'),
        UI.kpi('今日目标', dayObj.unitId, dayObj.unitName),
        UI.kpi('状态', Lesson.statusLabel(lesson.status), lesson.preparedAt ? '准备于 ' + String(lesson.preparedAt).slice(11, 16) : '')
      ]));

      if (lesson.prerequisites && lesson.prerequisites.quickReview) {
        wrap.appendChild(UI.card('前置知识检查', '只提示与补看，不修改 Master Plan',
          h('div', [
            h('div', { style: { fontSize: '13px', color: 'var(--warn)', marginBottom: '6px' },
              text: lesson.prerequisites.quickReview.note }),
            UI.table(['前置知识点', '掌握分', '状态', '需要达到'], lesson.prerequisites.weak.map(function (w) {
              return [w.kbId + ' ' + w.nameCn, w.mastery, UI.badge(w.band, w.mastery < 50 ? 'bad' : ''), w.need];
            })),
            h('div.btn-row', { style: { marginTop: '8px' } }, [
              h('button.btn.sm', { text: '打开这些知识卡片（5 分钟 Quick Review）', onclick: function () {
                Pages.kb.openCard(lesson.prerequisites.weak[0].kbId);
              } })
            ])
          ])));
      }

      /* 任务列表 + 当前任务 */
      if (!CUR().taskId || !Lesson.getTask(day, CUR().taskId)) {
        CUR().taskId = lesson.tasks[0].task_id;
        CUR().stepId = (lesson.tasks[0].steps[0] || {}).step_id || '';
      }
      var task = Lesson.getTask(day, CUR().taskId);
      if (!task.steps.some(function (s) { return s.step_id === CUR().stepId; })) {
        CUR().stepId = (task.steps[0] || {}).step_id || '';
      }
      var st = Lesson.getStep(day, CUR().taskId, CUR().stepId);

      var two = h('div.grid.g2', [
        renderTaskList(day, lesson),
        (function () {
          var right = h('div');
          /* 任务头部信息（§9） */
          right.appendChild(UI.card(task.title, task.task_type_cn + ' · ' + task.block,
            h('div', [
              h('div.grid.g3', [
                UI.kpi('Knowledge ID', task.knowledge_ids.length ? task.knowledge_ids.join(' ') : '—', task.objective ? task.objective.slice(0, 40) + '…' : ''),
                UI.kpi('预计时间', task.estimated_minutes + ' min', '核心 ' + task.core_minutes + ' min'),
                UI.kpi('任务状态', task.status === 'COMPLETED' ? '已完成' : (task.status === 'IN_PROGRESS' ? '学习中' : '未开始'),
                  task.result ? ('正确率 ' + task.result.accuracy + '%（' + task.result.correct + '/' + task.result.total + '）') : '')
              ]),
              h('div', { style: { marginTop: '10px' } }, (function () {
                var done = task.steps.filter(function (s) { return s.status === Lesson.STEP_STATUS.COMPLETED; }).length;
                return UI.barRow(Math.round(done / task.steps.length * 100));
              })()),
              /* Step 导航 */
              h('div.inline', { style: { marginTop: '10px', gap: '6px' } }, task.steps.map(function (s, i) {
                var active = s.step_id === CUR().stepId;
                return h('button.btn.sm' + (active ? '.primary' : ''), {
                  text: String(i + 1).padStart(2, '0') + ' ' + s.title.replace(/（.*?）/g, '').slice(0, 6),
                  title: s.title + '（' + s.estimated_minutes + ' min）',
                  style: s.status === Lesson.STEP_STATUS.COMPLETED && !active ? { borderColor: 'var(--ok)' } : {},
                  onclick: function () { CUR().stepId = s.step_id; global.App.rerender(); }
                });
              })),
              h('div.btn-row', { style: { marginTop: '10px' } }, [
                h('button.btn.sm.primary', { text: '完成本任务并结算',
                  disabled: task.status === 'COMPLETED',
                  onclick: function () {
                    var r = Lesson.completeTask(day, task.task_id);
                    if (!r.ok) { UI.toast(r.reason); return; }
                    var msg = r.result.accuracy == null ? '已标记完成（本次无客观题）' :
                      ('正确率 ' + r.result.accuracy + '%（' + r.result.correct + '/' + r.result.total + '）');
                    UI.modal('任务完成结算', h('div', [
                      h('div', { style: { fontSize: '13.5px', marginBottom: '8px' }, text: msg }),
                      r.mastery && r.mastery.length ? UI.table(['知识点', '掌握分', 'Confidence'], r.mastery.map(function (m) {
                        return [m.kbId, m.before + ' → ' + m.after, m.confidence];
                      })) : h('div.hint', { text: '本任务无客观题，未更新掌握分。' }),
                      h('div.hint', { style: { marginTop: '6px' }, text: '错题已进入错题本与复习队列；达标（≥80%）时已排入 +3 天与 +7 天复习。' })
                    ]));
                    global.App.rerender();
                  } })
              ])
            ])));
          /* 当前 step */
          if (st) right.appendChild(renderStepPanel(day, task, st));
          /* 完成今日课程 */
          var histCard = renderHistory(day, lesson);
          if (histCard) right.appendChild(histCard);
          right.appendChild(UI.card('完成今日课程', null, h('div', [
            h('div.hint', { style: { marginBottom: '8px' }, text: '所有任务完成后可结算整门课程（状态 → COMPLETED）。' }),
            h('div.btn-row', [
              h('button.btn.primary', { text: '完成今日课程', disabled: lesson.status === 'COMPLETED', onclick: function () {
                var r = Lesson.completeLesson(day);
                UI.toast(r.ok ? '今日课程已完成' : r.reason);
                global.App.rerender();
              } }),
              h('button.btn', { text: '查看错题本', onclick: function () { global.App.go('wrong'); } }),
              h('button.btn', { text: '查看复习队列', onclick: function () { global.App.go('review'); } })
            ])
          ])));
          return right;
        })()
      ]);
      wrap.appendChild(two);
      return wrap;
    }
  };


  /* ======================================================================
     异步准备：进度 / 取消 / 失败恢复（§6）
     ====================================================================== */
  var busy = { running: false, ctrl: null, day: null };

  /** 统一的「准备/重新准备」入口：Today 与 Lesson View 都走这里 */
  Pages.lesson.runPrepare = function (day, opts) {
    opts = opts || {};
    if (busy.running) { UI.toast('正在生成中，请稍候…'); return; }
    if (!global.AI) { UI.toast('AI 模块未加载'); return; }
    if (!AI.state().available) {
      UI.modal('需要启动本地 AI 服务', h('div', [
        h('p', { text: 'AI 模式需要先启动本地服务，并通过 http://127.0.0.1:8899 打开网页。' }),
        h('div.hint', { text: '1) 双击项目根目录的「启动AI课程生成.bat」' }),
        h('div.hint', { text: '2) 浏览器会自动打开 http://127.0.0.1:8899/' }),
        h('div.hint', { text: '3) 在 Settings → AI 课程生成设置 里填写接口地址、密钥、模型，并点「测试连接」' }),
        h('div.hint', { style: { marginTop: '6px' }, text: '当前原因：' + (AI.state().lastError || '本地服务未响应') }),
        h('div.btn-row', { style: { marginTop: '10px' } }, [
          h('button.btn.primary', { text: '去 Settings 配置', onclick: function () {
            UI.closeModal(); global.App.go('settings', { focus: 'ai' });
          } }),
          h('button.btn', { text: '改用本地课程', onclick: function () {
            UI.closeModal(); Pages.lesson.runLocal(day);
          } })
        ])
      ]), false);
      return;
    }
    var conf = AI.config();
    if (conf.mode !== 'ai') { Pages.lesson.runLocal(day); return; }

    busy.running = true; busy.day = day;
    busy.ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;

    var bar = h('div');
    var errBox = h('div');
    var cancelBtn = h('button.btn.danger', { text: '取消生成', onclick: function () {
      Lesson.cancelGeneration();
      if (busy.ctrl) busy.ctrl.abort();
      UI.toast('已请求取消（上游已产生的用量无法撤销）');
    } });
    var body = h('div', [
      h('div.hint', { style: { marginBottom: '8px' },
        text: '正在调用 AI 生成课程。生成不会修改 Master Plan，也不会改变学习状态。' }),
      bar, errBox, h('div.btn-row', { style: { marginTop: '10px' } }, [cancelBtn])
    ]);
    UI.modal('准备课程 · Day ' + day, body, false);

    function drawProgress(p) {
      UI.clear(bar);
      var pctVal = p.total ? Math.round(p.done / p.total * 100) : 0;
      bar.appendChild(h('div', { style: { fontSize: '13px', marginBottom: '6px' }, text: p.label || '' }));
      bar.appendChild(UI.barRow(pctVal, pctVal >= 100 ? 'ok' : ''));
      bar.appendChild(h('div.hint', { style: { marginTop: '4px' },
        text: '已完成 ' + p.done + '/' + p.total + ' 项任务' + (p.errors && p.errors.length ? '（有 ' + p.errors.length + ' 项待修复）' : '') }));
    }
    drawProgress({ done: 0, total: 1, label: '正在固定当天输入快照…' });

    var t0 = Date.now();
    Lesson.prepareAsync(day, {
      force: !!opts.force, onlyTaskIds: opts.onlyTaskIds || null,
      reason: opts.reason || '',
      batchSize: conf.batchSize,
      signal: busy.ctrl ? busy.ctrl.signal : null,
      onProgress: drawProgress
    }).then(function (r) {
      busy.running = false;
      if (r.ok) {
        if (bar.isConnected !== false || (global.App && typeof App.current === 'function' && App.current() === 'lesson')) {
          UI.closeModal();
          UI.toast('课程已就绪（' + ((Date.now() - t0) / 1000).toFixed(1) + ' 秒）');
          Pages.lesson.focus(day, '', '');
          global.App.go('lesson');
        } else {
          UI.toast('Day ' + day + ' 课程已就绪');
        }
        return;
      }
      // 失败：保留旧课程，给出可操作选项
      UI.clear(errBox);
      var errs = (r.error && r.error.errors) ? r.error.errors : [];
      errBox.appendChild(h('div', { style: { marginTop: '8px', padding: '9px 11px', background: 'var(--bad-soft)',
                                             borderRadius: '6px', fontSize: '12.5px' } }, [
        h('div', { style: { fontWeight: '600', color: 'var(--bad)', marginBottom: '3px' },
          text: r.cancelled ? '已取消' : '课程准备失败' }),
        h('div', { text: r.reason || '未知原因' }),
        r.done != null ? h('div.hint', { text: '本次成功 ' + r.done + '/' + r.total + ' 项' }) : null
      ]));
      if (errs.length) {
        errBox.appendChild(h('div', { style: { marginTop: '6px', maxHeight: '180px', overflow: 'auto' } },
          errs.slice(0, 12).map(function (e) {
            return h('div.hint', { text: '· ' + e.task_id + ' ' + e.field + '：' + e.message });
          })));
      }
      errBox.appendChild(h('div.btn-row', { style: { marginTop: '10px' } }, [
        r.canResume ? h('button.btn.primary', { text: '从 ' + r.done + '/' + r.total + ' 处继续生成', onclick: function () {
          UI.closeModal(); Pages.lesson.runPrepare(day, { force: false });
        } }) : null,
        h('button.btn', { text: '重试全部', onclick: function () {
          UI.closeModal(); Pages.lesson.runPrepare(day, { force: true, reason: '失败后重试' });
        } }),
        h('button.btn', { text: '改用本地课程（离线）', onclick: function () {
          UI.closeModal(); Pages.lesson.runLocal(day);
        } }),
        h('button.btn', { text: '关闭', onclick: UI.closeModal })
      ]));
      cancelBtn.style.display = 'none';
    });
  };

  /** 本地（离线）生成：保留原有能力 */
  Pages.lesson.runLocal = function (day) {
    var r = Lesson.prepare(day, { force: true });
    UI.toast(r.ok ? '已用本地模板生成（离线）' : ('生成失败：' + r.reason));
    Pages.lesson.focus(day, '', '');
    global.App.go('lesson');
    return r;
  };

  /* ---------- 版本历史 ---------- */
  /* ---------- 版本历史与旧版本查看（§8） ---------- */
  function renderHistory(day, lesson) {
    var hist = (lesson.history || []).slice().reverse();
    if (!hist.length) return null;
    return UI.card('版本历史', '旧课程的完整快照会保留（最近 2 个版本可完整查看）',
      h('div', hist.map(function (h_) {
        var can = !!h_.snapshot;
        return h('div', { style: { borderBottom: '1px solid var(--border)', padding: '8px 0' } }, [
          h('div.inline', [
            UI.badge('v' + h_.lesson_version, 'accent'),
            h('span', { style: { fontSize: '12.5px' } }, [h('b', { text: h_.reason || '' })]),
            h('span.hint', { text: String(h_.at || '').replace('T', ' ').slice(0, 16) }),
            h('span', { style: { flex: '1' } }),
            can ? h('button.btn.sm', { text: '查看该版本', onclick: function () {
              var snap = Lesson.getHistoryVersion(day, h_.lesson_version);
              if (!snap) { UI.toast('该版本快照已被清理'); return; }
              var body = h('div', [
                h('div.hint', { style: { marginBottom: '8px' },
                  text: '只读查看：该版本的题目与你的作答不会被套用到当前版本。' }),
                h('div', (snap.tasks || []).map(function (t) {
                  var done = (t.steps || []).filter(function (s) { return s.status === 'COMPLETED'; }).length;
                  var answered = 0, correct = 0;
                  (t.steps || []).forEach(function (s) {
                    Object.keys(s.response || {}).forEach(function (k) {
                      var r = s.response[k]; if (r && r.graded) { answered++; if (r.correct) correct++; }
                    });
                  });
                  return h('div', { style: { borderBottom: '1px solid var(--border)', padding: '7px 0' } }, [
                    h('div.inline', [
                      UI.badge(t.task_type_cn || t.task_type, ''), h('b', { text: t.title }),
                      h('span.hint', { text: (t.knowledge_ids || []).join(',') })
                    ]),
                    h('div.hint', { text: '步骤 ' + (t.steps || []).length + ' 个（已完成 ' + done + '），作答 ' + answered +
                                           ' 题，答对 ' + correct + ' 题，状态 ' + t.status })
                  ]);
                }))
              ]);
              UI.modal('历史版本 v' + h_.lesson_version, body);
            } }) : UI.badge('快照已清理（仅保留元数据）', '')
          ])
        ]);
      })));
  }

  /** 外部（Today 页等）指定要看哪个任务的哪一步 */
  Pages.lesson.focus = function (day, taskId, stepId) {
    var c = CUR();
    c.day = day; c.taskId = taskId || ''; c.stepId = stepId || '';
    global.__lessonDay = day;
  };

  Pages.lesson.prepareAndOpen = function (day) {
    var r = Lesson.prepare(day);
    CUR().day = day; CUR().taskId = ''; CUR().stepId = '';
    global.__lessonDay = day;
    UI.toast(r.ok ? '课程已就绪' : ('准备失败：' + r.reason));
    global.App.go('lesson');
  };
})(window);
