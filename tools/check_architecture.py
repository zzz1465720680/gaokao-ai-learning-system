#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tools/check_architecture.py — 全仓架构规范自动化守护门禁（Enforceable Architecture）

将已确立的关键架构边界转化为机器可执行的零依赖检查，防止架构熵回流：
  A1 index.html 加载顺序与静态资源存在性不变量
  A2 js/core/ 分层边界（禁止新增向 UI/Pages/App 的反向依赖）
  A3 PageLifecycle 统一注册完备性（草稿强刷与切页清理单源）
  A4 安全、打包与测试防 OOM 红线（build_app.py / dom-mock.cjs / IDB）
  A5 单文件复杂度棘轮（防新巨型文件膨胀，存量热点只降不升）
  A6 零依赖与前端语法红线（禁 package.json/打包器、禁 ESM/const/let/class/箭头函数/eval）
  A7 存储 Schema 与缓存串不变量（SCHEMA = 4、index.html 全量 ?v=、大快照禁无条件 keepalive）
  A8 后端安全、无控制台容错与本地回环代理契约（_origin_ok / NoCrossHostRedirect / stderr / ProxyHandler）
  A9 前端防分心与交互守卫（CSS [hidden] 覆写守卫、IME isComposing/229 守卫）
  A10 盲测复发缺陷棘轮（新有状态 UI 组件必含 isConnected 守卫、新 .cjs 循环 DOM Mock 必复用 dom-mock 或 enumerable: false）

用法：
    python -X utf8 tools/check_architecture.py
"""

import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# A2: 存量历史跨层引用白名单（禁止新增任何其他 js/core/*.js 反向引用 UI/Pages/App）
CORE_UI_ALLOWLIST = {
    'js/core/science-guide-modules-finish.js',
    'js/core/study_support.js',
}
UI_GLOBAL_RE = re.compile(r'\b(Pages|UI|App|FocusMode|Scratchpad|DesktopWindow)\b')

# A3: 必须向 PageLifecycle 注册草稿强刷的模块清单
REQUIRED_DRAFT_FLUSHER_FILES = (
    'js/ui/focus-mode.js',
    'js/ui/scratchpad.js',
    'js/ui/handwriting-pad.js',
    'js/ui/pages-navigation.js',
    'js/ui/pages-chinese-workbench.js',
    'js/ui/pages-settings.js',
    'js/ui/question-followup.js',
)

# A5: 单文件行数上限棘轮（新建文件硬上限 2000 行；存量超大文件锁定当前基线上限，拆完后同步下调）
DEFAULT_MAX_LINES = 2000
LEGACY_MONOLITH_CEILINGS = {
    'js/core/subjects.js': 2650,
    'js/core/lesson.js': 2350,
    'js/ui/scratchpad.js': 5900,
    'js/ui/pages-chinese-workbench.js': 7150,
    'js/ui/pages-physics.js': 4400,
    'js/ui/pages-star-map.js': 4300,
    'js/ui/physics-interactive-models.js': 3950,
    'js/ui/tablet-mode.js': 2300,
    'js/ui/handwriting-pad.js': 2100,
    'js/ui/focus-mode.js': 2100,
}


def read_text(rel_path, root=None):
    with open(os.path.join(root or ROOT, rel_path), encoding='utf-8') as f:
        return f.read()


def check_a1_index_order():
    errs = []
    html = read_text('index.html')
    scripts = [m.group(1).split('?')[0] for m in re.finditer(r'<script[^>]+src="([^"]+)"', html)]
    styles = [m.group(1).split('?')[0] for m in re.finditer(r'<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"', html)]

    for rel in scripts + styles:
        if not os.path.isfile(os.path.join(ROOT, rel)):
            errs.append('index.html 引用了不存在的资源：%s' % rel)

    def idx(name):
        try:
            return scripts.index(name)
        except ValueError:
            errs.append('index.html 缺少关键脚本：%s' % name)
            return -1

    i_store = idx('js/core/store.js')
    i_async = idx('js/core/async_utils.js')
    i_eng = idx('js/core/engine.js')
    i_rpol = idx('js/core/review_policy.js')
    i_cc = idx('js/core/course_content.js')
    i_bio = idx('js/data/biology.js')
    i_chi = idx('js/data/chinese.js')
    i_conn = idx('js/data/subjectConnections.js')
    i_uni = idx('js/data/studyCatalog.js')
    i_pack = idx('js/core/study_packs.js')
    i_subj = idx('js/core/subjects.js')
    i_rsel = idx('js/core/review_selector.js')
    i_qb5 = idx('js/core/qbank5.js')
    i_dom = idx('js/ui/dom.js')
    i_life = idx('js/ui/page-lifecycle.js')
    i_app = idx('js/ui/app.js')

    if i_store >= 0 and i_async >= 0 and not (i_store < i_async):
        errs.append('js/core/async_utils.js 必须位于 js/core/store.js 之后')
    if min(i_eng, i_rpol, i_cc) >= 0 and not (i_eng < i_rpol < i_cc):
        errs.append('核心加载序违规：必须满足 engine.js < review_policy.js < course_content.js')
    if min(i_bio, i_chi, i_conn, i_uni, i_pack, i_subj) >= 0:
        if not (i_bio < i_chi < i_conn < i_uni < i_pack < i_subj):
            errs.append('数据加载序违规：必须满足学科数据 < studyCatalog.js < study_packs.js < subjects.js')
    if min(i_subj, i_rsel, i_qb5) >= 0 and not (i_subj < i_rsel < i_qb5):
        errs.append('核心加载序违规：必须满足 subjects.js < review_selector.js < qbank5.js')
    excluded = {'js/data/unifiedLessons.js', 'js/data/questionBank5.js',
                'js/data/scienceGuideSeed.js', 'js/data/scienceGuides.js',
                'js/core/science-guide-modules.js', 'js/core/science-guide-modules-finish.js'}
    if any(rel in excluded or rel.startswith(('js/data/science-modules/', 'js/data/study-packs/')) for rel in scripts):
        errs.append('首屏不得执行整课、整库、旧理科模块或单课数据；按课包只能由固定清单加载')
    if not re.search(r'data-lazy-key="questionBank5"[^>]*data-url="js/data/questionBank5\.js\?v=', html):
        errs.append('完整真题库必须仍可由显式题库入口按版本加载')
    if i_dom >= 0 and i_life >= 0 and not (i_dom < i_life):
        errs.append('js/ui/page-lifecycle.js 必须位于 js/ui/dom.js 之后')
    if i_app >= 0 and i_app != len(scripts) - 1:
        errs.append('js/ui/app.js 必须是 index.html 最后一个加载的脚本')
    for s in scripts:
        if s.startswith('js/ui/pages-') and i_life >= 0 and scripts.index(s) < i_life:
            errs.append('%s 必须位于 js/ui/page-lifecycle.js 之后' % s)

    return errs


def check_a2_core_layering():
    errs = []
    core_dir = os.path.join(ROOT, 'js', 'core')
    for fn in sorted(os.listdir(core_dir)):
        if not fn.endswith('.js'):
            continue
        rel = 'js/core/' + fn
        if rel in CORE_UI_ALLOWLIST:
            continue
        txt = read_text(rel)
        # 去掉块注释和行注释避免误报文档提及
        stripped = re.sub(r'/\*[\s\S]*?\*/', '', txt)
        stripped = re.sub(r'//[^\n]*', '', stripped)
        hits = sorted(set(UI_GLOBAL_RE.findall(stripped)))
        if hits:
            errs.append('%s（core 层）违规反向引用 UI 全局符号：%s' % (rel, ', '.join(hits)))
    return errs


def check_a3_lifecycle_sot():
    errs = []
    for rel in REQUIRED_DRAFT_FLUSHER_FILES:
        txt = read_text(rel)
        if 'PageLifecycle.registerDraftFlusher(' not in txt:
            errs.append('%s 未向 PageLifecycle 注册草稿强刷（registerDraftFlusher）' % rel)

    for rel, needle in (
        ('js/ui/app.js', 'PageLifecycle.runCleanups(current)'),
        ('js/ui/app.js', 'PageLifecycle.flushAllDrafts()'),
        # 原生窗口也走这一条 JS 保存链，不在 Python 里复写草稿/Store 调用。
        ('js/ui/desktop-window.js', 'PageLifecycle.flushAllDraftsAsync()'),
        ('js/ui/desktop-window.js', 'flushForClose: flushForClose'),
        ('desktop_launcher.py', 'window.DesktopWindow.flushForClose('),
    ):
        txt = read_text(rel)
        if needle not in txt:
            errs.append('%s 必须统一经 %s 调度生命周期' % (rel, needle))

    return errs


def check_a4_security_and_hygiene():
    errs = []
    build_src = read_text('build_app.py')
    if re.search(r"['\"]server/data['\"]|\(\s*['\"]server['\"]\s*,\s*['\"]server['\"]\s*\)", build_src):
        errs.append('build_app.py 严禁整目录打包 server/ 或 server/data/')

    dom_mock = read_text('tools/tests/dom-mock.cjs')
    for prop in ('ownerDocument', 'parentNode', 'children', 'childNodes', 'style'):
        if prop not in dom_mock:
            errs.append('tools/tests/dom-mock.cjs 缺少关键属性定义：%s' % prop)
    if 'enumerable: false' not in dom_mock:
        errs.append('tools/tests/dom-mock.cjs 必须对循环树指针显式设置 enumerable: false')

    hw_src = read_text('js/ui/handwriting-pad.js')
    if '.count(' not in hw_src or '.openCursor(' not in hw_src:
        errs.append('js/ui/handwriting-pad.js 必须优先使用 IndexedDB count() + openCursor() 清理，禁止退回仅用 getAll()')

    return errs


def check_a5_size_ratchet():
    errs = []
    notes = []
    for sub in ('js/core', 'js/ui', 'server'):
        d = os.path.join(ROOT, sub)
        for fn in sorted(os.listdir(d)):
            if not (fn.endswith('.js') or fn.endswith('.py')):
                continue
            rel = '%s/%s' % (sub, fn)
            lines = read_text(rel).count('\n') + 1
            ceiling = LEGACY_MONOLITH_CEILINGS.get(rel, DEFAULT_MAX_LINES)
            if lines > ceiling:
                errs.append('%s 行数 %d 超出棘轮上限 %d（请按职责拆分而非继续堆叠单文件）' % (rel, lines, ceiling))
    notes.append('受检目录 js/core + js/ui + server，新建单文件上限 %d 行，存量热点 %d 处已锁定棘轮'
                 % (DEFAULT_MAX_LINES, len(LEGACY_MONOLITH_CEILINGS)))
    return errs, notes


FORBIDDEN_BUNDLER_FILES = (
    'package.json', 'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml',
    'tsconfig.json', 'vite.config.js', 'vite.config.ts',
    'webpack.config.js', 'rollup.config.js',
)

_JS_NON_CODE_RE = re.compile(
    r'/\*[\s\S]*?\*/'
    r'|//[^\n]*'
    r'|"(?:\\.|[^"\\\n])*"'
    r"|'(?:\\.|[^'\\\n])*'"
    r'|(?<=[=(:,\[!&|?;{}\n])\s*/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n])+/[gimsuy]*'
)

_ES6_FORBIDDEN_PATTERNS = (
    (re.compile(r'(?<![.\w$])\b(const|let)\s+[A-Za-z_$\[{]'), 'const/let 声明（须用 var）'),
    (re.compile(r'(?<![.\w$])\bclass\s+[A-Za-z_$]'), 'ES6 class 声明（须用 function）'),
    (re.compile(r'(?m)^\s*(?:import|export)\s+'), 'ESM import/export（零打包纯脚本禁止）'),
    (re.compile(r'=>'), '箭头函数 =>（须用 function）'),
    (re.compile(r'\beval\s*\(|\bnew\s+Function\s*\('), '禁止 eval / new Function 动态执行'),
)


def strip_js_non_code(src):
    """剥离注释、字符串字面量与前置表达式位正则字面量，保留纯语法骨架供静态扫描。"""
    return _JS_NON_CODE_RE.sub(' ', src)


def check_js_syntax_source(rel, src):
    """对单份前端源码执行 A6 语法与动态执行红线扫描，返回违规列表。"""
    errs = []
    cleaned = strip_js_non_code(src)
    for pat, label in _ES6_FORBIDDEN_PATTERNS:
        m = pat.search(cleaned)
        if m:
            errs.append('%s 触发前端语法红线：%s（命中 %r）' % (rel, label, m.group(0).strip()))
    return errs


def check_a6_zero_dep_and_syntax(root=None):
    base = root or ROOT
    errs = []
    for fn in FORBIDDEN_BUNDLER_FILES:
        if os.path.exists(os.path.join(base, fn)):
            errs.append('根目录禁止引入前端包管理/打包配置：%s' % fn)
    for sub in ('js/core', 'js/ui'):
        d = os.path.join(base, sub)
        if not os.path.isdir(d):
            continue
        for fn in sorted(os.listdir(d)):
            if not fn.endswith('.js'):
                continue
            rel = '%s/%s' % (sub, fn)
            with open(os.path.join(base, rel), encoding='utf-8') as f:
                errs.extend(check_js_syntax_source(rel, f.read()))
    return errs


def check_a7_storage_and_cache(root=None):
    base = root or ROOT
    errs = []
    store_src = read_text('js/core/store.js', base)
    m_schema = re.search(r'\bvar\s+SCHEMA\s*=\s*(\d+)\s*;', store_src)
    if not m_schema or m_schema.group(1) != '4':
        errs.append('js/core/store.js 必须保持 var SCHEMA = 4;（严禁无授权升 5 以防误触发清空迁移）')
    if 'keepalive: true' in store_src and '60' not in store_src and '61440' not in store_src and '65536' not in store_src:
        errs.append('js/core/store.js 禁止对大快照无阈值判断地启用 fetch keepalive: true')

    html = read_text('index.html', base)
    local_assets = re.findall(r'(?:src|href)="((?:js|css)/[^"]+)"', html)
    missing_v = [a for a in local_assets if '?v=' not in a]
    for a in missing_v:
        errs.append('index.html 本地资源缺少 ?v= 缓存串（ai_server 启用 immutable 强缓存）：%s' % a)
    return errs


def check_a8_backend_security(root=None):
    base = root or ROOT
    errs = []
    srv = read_text('server/ai_server.py', base)
    if '_origin_ok' not in srv:
        errs.append('server/ai_server.py 缺少 _origin_ok Loopback + Origin 门禁')
    if 'sys.stderr' not in srv:
        errs.append('server/ai_server.py 缺少无控制台 sys.stderr is None 容错处理')

    proxy_path = os.path.join(base, 'server/ai_proxy.py')
    proxy_src = read_text('server/ai_proxy.py', base) if os.path.isfile(proxy_path) else srv
    if 'NoCrossHostRedirect' not in (srv + proxy_src):
        errs.append('server/ai_server.py 或 ai_proxy.py 缺少 NoCrossHostRedirect 跨主机重定向拦截')

    launcher = read_text('desktop_launcher.py', base)
    if 'ProxyHandler({})' not in launcher:
        errs.append('desktop_launcher.py 本地健康检查必须使用 ProxyHandler({}) 绕过系统代理')

    ai_js = read_text('js/core/ai.js', base)
    if 'function isConfigured' not in ai_js and 'isConfigured:' not in ai_js:
        errs.append('js/core/ai.js 缺少现行统一就绪接口 AI.isConfigured()')
    return errs


def check_a9_ui_guards(root=None):
    base = root or ROOT
    errs = []
    for rel in ('css/focus-mode.css', 'css/study-assist.css', 'css/word-lookup.css'):
        p = os.path.join(base, rel)
        if not os.path.isfile(p):
            errs.append('缺少核心浮层样式文件：%s' % rel)
            continue
        css = read_text(rel, base)
        if '[hidden]' not in css:
            errs.append('%s 缺少 [hidden] { display: none !important; } 显式守卫' % rel)

    for rel in ('js/ui/study-assist.js', 'js/ui/question-followup.js', 'js/ui/focus-mode.js'):
        p = os.path.join(base, rel)
        if not os.path.isfile(p):
            continue
        txt = read_text(rel, base)
        if 'isComposing' not in txt and '229' not in txt:
            errs.append('%s 缺少中文输入法组合态守卫（e.isComposing || e.keyCode === 229）' % rel)
    return errs


LEGACY_ISCONNECTED_ALLOWLIST = {
    'js/ui/focus-mode.js',
}

LEGACY_CYCLIC_MOCK_ALLOWLIST = {
    'ai-chinese-assist-upgrade.cjs',
    'boot-splash.cjs',
    'chinese-workbench-ui-eval.cjs',
    'cwb-ui-challenger-stress.cjs',
    'selection-controlled-range.cjs',
}


def check_a10_recurring_defect_ratchets(root=None):
    base = root or ROOT
    errs = []
    ui_dir = os.path.join(base, 'js', 'ui')
    if os.path.isdir(ui_dir):
        for fn in sorted(os.listdir(ui_dir)):
            if not fn.endswith('.js'):
                continue
            rel = 'js/ui/' + fn
            if rel in LEGACY_ISCONNECTED_ALLOWLIST:
                continue
            txt = read_text(rel, base)
            if 'PageLifecycle.registerDraftFlusher' in txt and 'addEventListener(' in txt:
                if 'isConnected' not in txt:
                    errs.append('%s 注册了草稿强刷与事件监听，但缺少 isConnected 节点存活自解绑守卫' % rel)

    tdir = os.path.join(base, 'tools', 'tests')
    if os.path.isdir(tdir):
        for fn in sorted(os.listdir(tdir)):
            if not fn.endswith('.cjs') or fn == 'dom-mock.cjs' or fn in LEGACY_CYCLIC_MOCK_ALLOWLIST:
                continue
            txt = read_text('tools/tests/' + fn, base)
            if 'parentNode' in txt and 'children' in txt:
                if ('dom-mock' not in txt) and ('enumerable: false' not in txt) and ('enumerable:false' not in txt):
                    errs.append('tools/tests/%s 自建循环 DOM Mock（parentNode+children）未复用 dom-mock.cjs 且未设 enumerable: false（防 Node v24 assert/strict 爆内存）' % fn)
    return errs


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    sections = [
        ('A1', 'index.html 脚本加载顺序与资源存在性', check_a1_index_order(), []),
        ('A2', 'js/core/ 分层边界（禁止新增反向 UI 依赖）', check_a2_core_layering(), []),
        ('A3', 'PageLifecycle 生命周期与草稿强刷单源完备性', check_a3_lifecycle_sot(), []),
        ('A4', '安全、打包白名单与测试防 OOM 红线', check_a4_security_and_hygiene(), []),
    ]
    a5_errs, a5_notes = check_a5_size_ratchet()
    sections.append(('A5', '单文件复杂度棘轮（防新巨型文件膨胀）', a5_errs, a5_notes))
    sections.append(('A6', '零依赖与前端语法红线（禁打包器/ESM/const/let/class/箭头函数/eval）', check_a6_zero_dep_and_syntax(), []))
    sections.append(('A7', '存储 SCHEMA = 4 与 index.html 全量 ?v= 缓存串不变量', check_a7_storage_and_cache(), []))
    sections.append(('A8', '后端安全、无控制台容错与本地回环代理契约', check_a8_backend_security(), []))
    sections.append(('A9', '前端 [hidden] 覆写守卫与 IME 组合态守卫', check_a9_ui_guards(), []))
    sections.append(('A10', '盲测复发缺陷棘轮（isConnected 存活守卫与循环 DOM Mock 防 OOM）', check_a10_recurring_defect_ratchets(), []))

    print('=' * 72)
    print('全仓架构规范自动化守护门禁 (tools/check_architecture.py)')
    print('=' * 72)
    failed = False
    for code, title, errs, notes in sections:
        mark = '❌' if errs else '✅'
        if errs:
            failed = True
        print('%s %s %s%s' % (mark, code, title, '（%d 处问题）' % len(errs) if errs else ''))
        for e in errs:
            print('     - %s' % e)
        for n in notes:
            print('     · %s' % n)
    print('-' * 72)
    if failed:
        print('架构门禁未通过：请修复上述架构边界违规项。')
        return 1
    print('架构门禁通过：加载序、分层、生命周期单源、安全与复杂度棘轮全部合规。')
    return 0


if __name__ == '__main__':
    sys.exit(main())
