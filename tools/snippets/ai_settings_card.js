      /* --- AI 课程生成设置（V5） --- */
      (function aiSettings() {
        var st = (global.AI && AI.state()) || { available: false, status: null, lastError: '' };
        var conf = global.AI ? AI.config() : { mode: 'local', baseUrl: '', model: '', timeoutMs: 60000, maxTokens: 4000, temperature: 0.3, remember: false };
        var svc = st.status || {};

        var modeSel = UI.select([
          { value: 'local', label: '本地课程（离线，零网络请求）' },
          { value: 'ai', label: 'AI 课程（调用你配置的接口）' }
        ], conf.mode);
        var urlIn = UI.input(conf.baseUrl, { placeholder: '例如 https://api.example.com/v1' });
        var keyIn = UI.h('input', { type: 'password', placeholder: svc.has_key ? '已配置（留空表示不修改）' : '粘贴你的 API Key' });
        var modelIn = UI.input(conf.model, { placeholder: '手动填写模型名，例如 gpt-4o-mini / qwen-plus' });
        var tmoIn = UI.input(conf.timeoutMs, { type: 'number', min: 5000, step: 1000 });
        var maxTokIn = UI.input(conf.maxTokens, { type: 'number', min: 256, step: 256 });
        var tempIn = UI.input(conf.temperature, { type: 'number', min: 0, max: 2, step: 0.1 });
        var batchIn = UI.input(conf.batchSize || 1, { type: 'number', min: 1, max: 3 });
        var rememberIn = UI.h('input', { type: 'checkbox' });
        if (conf.remember) rememberIn.checked = true;

        var statusBox = h('div', { style: { marginBottom: '10px' } });
        function drawStatus() {
          UI.clear(statusBox);
          statusBox.appendChild(h('div.inline', { style: { marginBottom: '5px' } }, [
            UI.badge('本地服务 ' + (st.available ? '可用' : '不可用'), st.available ? 'ok' : 'bad'),
            UI.badge('当前模式 ' + (conf.mode === 'ai' ? 'AI 课程' : '本地课程'), conf.mode === 'ai' ? 'accent' : ''),
            UI.badge(svc.has_key ? ('密钥已配置（长度 ' + svc.key_length + '）') : '密钥未配置', svc.has_key ? 'ok' : 'warn'),
            svc.model ? UI.badge('模型 ' + svc.model, '') : null,
            svc.key_store ? UI.badge('密钥存储 ' + svc.key_store, '') : null
          ]));
          statusBox.appendChild(h('div.hint', { text: st.available
            ? '服务版本 ' + (svc.service_version || '') + '　协议 ' + (Lesson.LIVE.protocol || '') +
              '　Prompt ' + (svc.prompt_version || '') + '　Schema ' + (svc.schema_version || '')
            : ('无法连接本地服务：' + (st.lastError || '') + '。请双击项目根目录「启动AI课程生成.bat」，' +
               '并通过 http://127.0.0.1:8899/ 打开网页后再配置。') }));
          if (!st.available && (global.location || {}).protocol === 'file:') {
            statusBox.appendChild(h('div.hint', { style: { color: 'var(--warn)', marginTop: '4px' },
              text: '检测到你是用 file:// 双击打开的：这种打开方式无法调用本地服务，' +
                    '而且浏览器存储与 localhost 不互通。请改用启动器打开，并按「数据迁移」一节的说明导入备份。' }));
          }
          statusBox.appendChild(h('div.hint', { style: { marginTop: '4px', color: 'var(--text-3)' },
            text: '🔒 密钥只发送给本机服务，不写入网页源码、localStorage、课程 JSON 或任何备份文件；本页也不会回显完整密钥。' }));
        }
        drawStatus();

        var hint = h('div', { style: { fontSize: '12.5px', lineHeight: '1.85', marginBottom: '10px' } }, [
          h('div', { html: '<b>接口地址怎么填（只支持 Chat Completions 兼容协议）</b>' }),
          h('div', { text: '填「基础地址」即可，系统会自动补 /chat/completions：' }),
          h('div.hint', { text: '· https://api.example.com/v1　→ 实际请求 https://api.example.com/v1/chat/completions' }),
          h('div.hint', { text: '· https://api.example.com/v1/（带尾斜杠）→ 同样正确，不会重复拼接' }),
          h('div.hint', { text: '· https://api.example.com/v1/chat/completions（完整地址）→ 原样使用' }),
          h('div.hint', { text: '· 若服务用自定义前缀（如 /openai/v1），照实填写即可' }),
          h('div.hint', { style: { marginTop: '4px', color: 'var(--warn)' },
            text: '只实现了 Chat Completions 一种协议；不是该协议的接口会在「测试连接」时明确报错，不会假装可用。' })
        ]);

        var modelList = h('div', { style: { marginTop: '6px' } });

        var advanced = h('details', { style: { marginTop: '10px' } }, [
          h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: '600' }, text: '高级选项（一般不用改）' }),
          h('div', { style: { marginTop: '8px' } }, [
            h('div.grid.g3', [
              UI.field('请求超时（毫秒）', tmoIn),
              UI.field('输出长度上限（tokens）', maxTokIn),
              UI.field('温度 temperature', tempIn)
            ]),
            h('div.grid.g2', [
              UI.field('每批生成任务数（1 最稳，3 最省调用次数）', batchIn),
              h('label.field', [h('span', { text: '在服务端保存密钥（Windows DPAPI 加密）' }),
                h('div.inline', [rememberIn, h('span.hint', { text: '不勾选则只存在服务进程内存，重启服务后需重填' })])])
            ]),
            h('div.hint', { text: '若模型不支持 temperature / max_tokens，服务会返回 400 与明确提示，把对应值调低或改用默认即可。' })
          ])
        ]);

        function readForm() {
          return {
            mode: modeSel.value,
            baseUrl: urlIn.value.trim(),
            apiKey: keyIn.value.trim(),
            model: modelIn.value.trim(),
            timeoutMs: parseInt(tmoIn.value, 10) || 60000,
            maxTokens: parseInt(maxTokIn.value, 10) || 4000,
            temperature: parseFloat(tempIn.value),
            batchSize: Math.max(1, Math.min(3, parseInt(batchIn.value, 10) || 1)),
            remember: !!rememberIn.checked
          };
        }

        var out = h('div', { id: 'aiOut', style: { marginTop: '10px' } });
        function say(node) { UI.clear(out); out.appendChild(node); }

        var actions = h('div.btn-row', { style: { marginTop: '10px' } }, [
          h('button.btn.primary', { text: '保存配置', onclick: function () {
            if (!st.available) { UI.toast('本地服务不可用，无法保存'); return; }
            var f = readForm();
            if (f.mode === 'ai' && (!f.baseUrl || !f.model)) { UI.toast('AI 模式需要填写接口地址与模型名'); return; }
            AI.saveConfig(f).then(function (data) {
              keyIn.value = '';
              conf = AI.config();
              st = AI.state(); svc = data || {};
              drawStatus();
              say(h('div', { style: { fontSize: '12.5px' } }, [
                UI.badge('已保存', 'ok'), ' ' + (data && data.note ? data.note : '')
              ]));
              UI.toast('配置已保存（密钥未写入浏览器存储）');
            }).catch(function (e) {
              say(h('div', { style: { fontSize: '12.5px', color: 'var(--bad)' }, text: '保存失败：' + e.message }));
            });
          } }),
          h('button.btn', { text: '测试连接', onclick: function () {
            if (!st.available) { UI.toast('本地服务不可用'); return; }
            say(h('div.hint', { text: '正在向所选模型发送一个最小请求，验证鉴权、模型调用与响应解析…' }));
            AI.testConnection().then(function (r) {
              if (r.ok) {
                say(h('div', { style: { fontSize: '12.5px' } }, [
                  UI.badge('连接成功', 'ok'), ' ' + r.data.message,
                  h('div.hint', { text: '模型：' + r.data.model + '　耗时 ' + r.data.elapsed_ms + ' ms　返回：' + r.data.reply }),
                  h('div.hint', { text: r.data.note })
                ]));
              } else {
                var err = r.error || {};
                say(h('div', { style: { fontSize: '12.5px' } }, [
                  UI.badge('测试失败', 'bad'), ' ' + AI.explainError(err),
                  err.detail ? h('div.hint', { style: { whiteSpace: 'pre-wrap' }, text: String(err.detail).slice(0, 300) }) : null,
                  err.hint ? h('div.hint', { style: { whiteSpace: 'pre-wrap', marginTop: '4px' }, text: err.hint }) : null
                ]));
              }
              st = AI.state(); drawStatus();
            });
          } }),
          h('button.btn', { text: '获取模型列表（可选）', onclick: function () {
            if (!st.available) { UI.toast('本地服务不可用'); return; }
            UI.clear(modelList);
            modelList.appendChild(h('div.hint', { text: '正在获取模型列表…' }));
            AI.listModels().then(function (r) {
              UI.clear(modelList);
              if (r.ok && r.models.length) {
                modelList.appendChild(h('div', [
                  h('div.hint', { text: '点选即可填入模型名（共 ' + r.models.length + ' 个）：' }),
                  h('div.inline', { style: { gap: '5px', flexWrap: 'wrap' } }, r.models.slice(0, 40).map(function (m) {
                    return h('button.btn.sm', { text: m, onclick: function () { modelIn.value = m; UI.toast('已填入 ' + m); } });
                  }))
                ]));
              } else {
                modelList.appendChild(h('div.hint', { text: '无法获取模型列表：' + ((r.error && r.error.message) || '') +
                  '（部分服务不提供该接口，可手动填写模型名）' }));
              }
            });
          } }),
          h('button.btn.danger', { text: '清除密钥', onclick: function () {
            if (!st.available) { UI.toast('本地服务不可用'); return; }
            AI.clearKey().then(function () {
              keyIn.value = ''; st = AI.state(); svc = AI.state().status || {};
              drawStatus();
              say(h('div', { style: { fontSize: '12.5px' } }, [UI.badge('已清除', 'ok'), ' 密钥已从服务与磁盘移除']));
            });
          } })
        ]);

        wrap.appendChild(UI.card('AI 课程生成设置', '填写接口地址 / 密钥 / 模型 → 测试连接 → 到 Today 点「准备今日课程」',
          h('div', [statusBox, hint,
            h('div.grid.g2', [UI.field('生成模式', modeSel), UI.field('模型名称（手动填写）', modelIn)]),
            UI.field('接口地址（基础地址，只支持 Chat Completions 兼容协议）', urlIn),
            UI.field('API Key（密码输入，保存后不回显）', keyIn),
            modelList, advanced, actions, out
          ]),
          h('button.btn.sm', { text: '刷新服务状态', onclick: function () {
            AI.refreshStatus().then(function () {
              st = AI.state(); svc = st.status || {}; conf = AI.config(); drawStatus();
              UI.toast(st.available ? '本地服务可用' : '本地服务不可用');
            });
          } })));
      })();

      /* --- 数据备份 --- */
