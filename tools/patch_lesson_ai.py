# -*- coding: utf-8 -*-
"""
patch_lesson_ai.py — 把 AI 备课模块注入 js/core/lesson.js

做三件事（幂等，可重复运行）：
  1) 在 LIVE 段之前插入 AI 备课模块（来自 tools/snippets/lesson_ai_block.js）
  2) 用真实实现替换原来的 LIVE 占位段
  3) 在导出对象里补充 AI 相关 API
"""
import io
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
LESSON = os.path.join(ROOT, 'js', 'core', 'lesson.js')
BLOCK_FILE = os.path.join(HERE, 'snippets', 'lesson_ai_block.js')

MARK = 'AI 备课：输入快照'
ANCHOR = '  /* =======================  可选：LIVE AI MODE 预留（§22）  ======================='


def main():
    src = io.open(LESSON, encoding='utf-8').read()
    block = io.open(BLOCK_FILE, encoding='utf-8').read()

    if MARK in src:
        print('已注入过，跳过插入。')
    else:
        assert ANCHOR in src, '找不到 LIVE 段锚点'
        src = src.replace(ANCHOR, block.rstrip() + '\n\n' + ANCHOR, 1)
        print('已插入 AI 备课模块（%d 字符）' % len(block))

    # 替换 LIVE 段（从锚点起到 global.Lesson = { 之前）
    start = src.index(ANCHOR)
    end = src.index('global.Lesson = {', start)
    new_live = """  /* =======================  LIVE AI MODE（已实现，§22 更新）  =======================
     真实调用链：网页 → 本地服务(server/ai_server.py) → Chat Completions 兼容接口。
     密钥由本地服务保管；前端 localStorage 永不保存密钥。
     ============================================================================ */
  var LIVE = {
    available: true,
    service: 'server/ai_server.py',
    protocol: 'Chat Completions 兼容（POST {base}/chat/completions）',
    note: 'AI 模式需先启动本地服务，并通过 http://127.0.0.1:8899 打开网页；' +
          '本地服务负责保管密钥与转发请求，前端不接触完整密钥。',
    spec: GENERATOR_SPEC,
    contractVersion: { prompt: 'lesson-prompt-v1', schema: 'lesson-content-1' }
  };

"""
    src = src[:start] + new_live + src[end:]
    print('已更新 LIVE 段')

    add = """    prepare: prepare, regenerate: regenerate, getLesson: getLesson, getTask: getTask, getStep: getStep,
    // AI 备课（V5）
    buildDaySnapshot: buildDaySnapshot, prepareAsync: prepareAsync, assembleLesson: assembleLesson,
    cancelGeneration: cancelGeneration, generationActive: function () { return !!GEN.active; },
    getHistoryVersion: getHistoryVersion, healStalePreparation: healStalePreparation,
    startLesson: startLesson, pushHistory: pushHistory, saveSafe: saveSafe,
    dailyTemplates: function () { return Object.keys(TEMPLATE_CN); },"""
    old = "    prepare: prepare, regenerate: regenerate, getLesson: getLesson, getTask: getTask, getStep: getStep,"
    if 'prepareAsync: prepareAsync' not in src:
        assert old in src, '找不到导出锚点'
        src = src.replace(old, add, 1)
        print('已补充导出 API')
    else:
        print('导出 API 已存在，跳过。')

    io.open(LESSON, 'w', encoding='utf-8').write(src)
    print('写回 %s（%d 字符）' % (LESSON, len(src)))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
