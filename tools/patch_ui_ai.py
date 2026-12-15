# -*- coding: utf-8 -*-
"""
patch_ui_ai.py — 为 pages-lesson.js / pages-dashboard.js / pages-plan.js 注入 AI 相关 UI
  · pages-lesson.js   : passage / rubric 区块、open 题、异步准备(进度+取消)、版本历史
  · pages-dashboard.js: Today 的 AI 入口、异步准备、配置 AI 快捷入口
  · pages-plan.js     : Settings 的「AI 课程生成设置」
幂等：重复运行不会重复插入。
"""
import io
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


def patch(path, pairs, required=True):
    full = os.path.join(ROOT, path)
    s = io.open(full, encoding='utf-8').read()
    n = 0
    for item in pairs:
        old, new = item[0], item[1]
        marker = item[2] if len(item) > 2 else None
        if marker and marker in s:
            continue
        if old not in s:
            if required:
                raise AssertionError('在 %s 中找不到锚点：%s' % (path, old[:70]))
            continue
        s = s.replace(old, new, 1)
        n += 1
    io.open(full, 'w', encoding='utf-8').write(s)
    print('  %-26s 注入 %d 处' % (path, n))


# --------------------------------------------------------------------------
# 1) pages-lesson.js
# --------------------------------------------------------------------------
LESSON_SECTION = """    if (sec.type === 'passage') {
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
  }"""

OPEN_Q = """    } else if (q.type === 'open') {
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
    } else {"""

PREPARE_UI = """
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
            UI.closeModal(); global.App.go('settings');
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
        UI.closeModal();
        UI.toast('课程已就绪（' + ((Date.now() - t0) / 1000).toFixed(1) + ' 秒）');
        Pages.lesson.focus(day, '', '');
        global.App.go('lesson');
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
    var r = Lesson.prepare(day);
    UI.toast(r.ok ? '已用本地模板生成（离线）' : ('生成失败：' + r.reason));
    Pages.lesson.focus(day, '', '');
    global.App.go('lesson');
    return r;
  };
"""

HISTORY_UI = """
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
"""

QUESTIONS = [
    # Lesson View：新增区块类型
    ("    return null;\n  }\n\n  /** 自由输入区",
     LESSON_SECTION + "\n\n  /** 自由输入区"),
    # Lesson View：open 题分支
    ("    } else {\n      // 其他类型（如自评）：bypass 判定",
     OPEN_Q + "\n      // 其他类型（如自评）：bypass 判定"),
    # Lesson View：把 prepare 相关 UI 加进去（放在 Pages.lesson.focus 之前）
    ("  /** 外部（Today 页等）指定要看哪个任务的哪一步 */",
     PREPARE_UI + "\n  /* ---------- 版本历史 ---------- */" + HISTORY_UI +
     "\n  /** 外部（Today 页等）指定要看哪个任务的哪一步 */"),
]

if __name__ == '__main__':
    print('注入 UI：')
    patch('js/ui/pages-lesson.js', QUESTIONS)
    print('完成')
