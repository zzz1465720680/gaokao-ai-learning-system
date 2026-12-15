---
name: focus-ui-aesthetics
description: 设计或重构专注模式、弹窗遮罩、侧滑伴读面板、悬浮工具条及自定义 SVG 动效时使用，统一延续「宣纸竹青 · 暗夜书桌」视觉质感、克制缓动与防分心交互规范。
---

# 专注动效与纸墨美学指南

适用场景：新增或改版全屏遮罩、侧边抽屉面板、浮空工具条、开场/暂停弹窗及内联 SVG 交互动效。

> 前端 ES5 语法、`?v=` 缓存串、`[hidden]` 守卫与 IME 组合态守卫已由 `tools/check_architecture.py`（A6/A7/A9）自动门禁校验，本指南只保留不可机检的审美与交互判断。

## 一、核心视觉语言（「宣纸竹青 · 暗夜书桌」）

1. **双主题磨砂纸面与顶缘暖光**：浅色在 `--surface` 混入纸色（`color-mix(in srgb, var(--surface) 92%, #f6f2e8)`），深色（`html[data-theme="dark"]`）采用深青墨玻璃底（`rgba(23, 33, 34, 0.92)`）；顶部叠加柔和琥珀径向微光与 `backdrop-filter: blur(14px–18px)`、`inset 0 1px 0` 顶棱微光，避免纯白/纯黑硬色块。
2. **浮岛造型**：侧滑伴读非吸附态保留外边距（`14px`）与大圆角（`20px`），吸附态 `.is-docked` 过渡为直角贴合；悬浮微条用胶囊圆角（`999px`）。
3. **背景退后与焦点锁定**：全屏弹窗/暂停遮罩展开时，底层 `#app` 施加柔和退后态（`grayscale(0.55) brightness(0.76) scale(0.992)`）。

## 二、动效曲线与空间协同

1. **统一缓动**：入场/侧滑/让位统一 `cubic-bezier(.22, 1, .36, 1)`（`0.18s–0.26s`）；拖拽调宽（`body.study-assist-resizing`）设 `transition: none !important` 保持 1:1 跟手。
2. **减弱动态降级**：所有 `@keyframes` 与过渡必须在 `@media (prefers-reduced-motion: reduce)` 中完整归零。

## 三、氛围 SVG 与防分心交互

1. **纯内联矢量分层**：进度弧、刻度轨道与轻呼吸光环，禁外链图片/复杂滤镜。
2. **留在学习流中**：文案克制不说教；杂念收纳进可持久化便签（经 `PageLifecycle.registerDraftFlusher` 强刷防丢）；退出行动置底弱化并给温和二次确认；`Escape` 按「`#modalBack` → 划词/伴读 → 专注暂停遮罩」分层消费。
