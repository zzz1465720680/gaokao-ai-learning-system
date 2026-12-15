#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tools/physics_svg_mech_em.py — 为物理力学(MECH 25课)、电磁学(EM 32课)、综合(SYN 1课)
共 58 节静态图课程生成「一课一图一物理情景」精准静态教学 SVG。

输出：assets/figures/physics/<KID>.svg（viewBox="0 0 680 380"，浅色阅读适配，XML 严格校验）。
暴露接口：
  - SUPPORTED_KIDS
  - render_svg(kid: str) -> str | None
  - generate_all(out_dir=None) -> int
  - verify_all(out_dir=None) -> int
"""

import argparse
import math
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / 'assets' / 'figures' / 'physics'

FONT_FAMILY = "'PingFang SC','Microsoft YaHei',sans-serif"

# 配色表：浅色亮色阅读页专用高对比科学制图色板
C_BG = '#f8fafc'
C_CARD = '#ffffff'
C_BORDER = '#dce7ed'
C_INK = '#173047'
C_SLATE = '#334155'
C_MUTED = '#64748b'
C_GRID = '#e2e8f0'
C_BLUE = '#1268b3'
C_BLUE_BG = '#eff6ff'
C_TEAL = '#087f80'
C_TEAL_BG = '#ecfdf5'
C_ORANGE = '#bd5d15'
C_ORANGE_BG = '#fff7ed'
C_RED = '#b04437'
C_RED_BG = '#fef2f2'
C_PURPLE = '#6d28d9'
C_PURPLE_BG = '#f5f3ff'

MOD_BADGE = {
    'MECH': ('力学', C_BLUE, C_BLUE_BG),
    'EM': ('电磁', C_TEAL, C_TEAL_BG),
    'SYN': ('综合', C_PURPLE, C_PURPLE_BG),
}


def _defs():
    colors = [
        ('ink', C_INK),
        ('slate', C_SLATE),
        ('blue', C_BLUE),
        ('teal', C_TEAL),
        ('orange', C_ORANGE),
        ('red', C_RED),
        ('purple', C_PURPLE),
        ('gray', '#94a3b8'),
    ]
    markers = []
    for name, col in colors:
        markers.append(
            f'<marker id="arr-{name}" viewBox="0 0 10 10" refX="8" refY="5" '
            f'markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
            f'<path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="{col}"/></marker>'
        )
    return '<defs>\n    ' + '\n    '.join(markers) + '\n  </defs>'


def _frame(kid, title, subtitle, body_svg, footer_text, desc_text=''):
    mod = kid.split('-')[1]
    mod_cn, badge_col, badge_bg = MOD_BADGE.get(mod, ('物理', C_BLUE, C_BLUE_BG))
    desc = desc_text or f'{title}：{footer_text}'
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="680" height="380" viewBox="0 0 680 380" role="img" aria-label="{escape(title)}">
  <title>{escape(title)}</title>
  <desc>{escape(desc)}</desc>
  {_defs()}
  <rect x="0" y="0" width="680" height="380" rx="12" fill="{C_BG}"/>
  <g font-family="{FONT_FAMILY}" fill="{C_INK}">
    <!-- 顶部标题栏 -->
    <rect x="14" y="10" width="652" height="38" rx="8" fill="{C_CARD}" stroke="{C_BORDER}" stroke-width="1.2"/>
    <rect x="22" y="17" width="118" height="24" rx="5" fill="{badge_col}"/>
    <text x="81" y="33.5" text-anchor="middle" font-size="12" font-weight="bold" fill="#ffffff">{escape(kid)}</text>
    <text x="150" y="34" font-size="15" font-weight="bold" fill="{C_INK}">{escape(title)}</text>
    <text x="654" y="33.5" text-anchor="end" font-size="12" fill="{C_MUTED}">{escape(mod_cn)} · {escape(subtitle)}</text>
    <!-- 主物理情景画布 -->
    <rect x="14" y="54" width="652" height="278" rx="10" fill="{C_CARD}" stroke="{C_BORDER}" stroke-width="1.2"/>
    {body_svg}
    <!-- 底部核心判据栏 -->
    <rect x="14" y="338" width="652" height="32" rx="7" fill="{badge_bg}" stroke="{C_BORDER}" stroke-width="1"/>
    <text x="26" y="358.5" font-size="12.5" font-weight="bold" fill="{badge_col}">核心规律：</text>
    <text x="96" y="358.5" font-size="12.5" fill="{C_INK}">{escape(footer_text)}</text>
  </g>
</svg>
"""


# ---------------------------------------------------------------------------
# 基础物理绘图原语（确保线型、箭头、符号、坐标系、电路元件统一清晰）
# ---------------------------------------------------------------------------

def _arrow(x1, y1, x2, y2, color_name='blue', stroke=None, width=2.4, dash='', double=False):
    col_map = {
        'ink': C_INK, 'slate': C_SLATE, 'blue': C_BLUE, 'teal': C_TEAL,
        'orange': C_ORANGE, 'red': C_RED, 'purple': C_PURPLE, 'gray': '#94a3b8',
    }
    col = stroke or col_map.get(color_name, C_BLUE)
    d_attr = f' stroke-dasharray="{dash}"' if dash else ''
    ms = f' marker-start="url(#arr-{color_name})"' if double else ''
    return (
        f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" '
        f'stroke="{col}" stroke-width="{width}"{d_attr}{ms} marker-end="url(#arr-{color_name})"/>'
    )


def _line(x1, y1, x2, y2, color=C_SLATE, width=1.8, dash=''):
    d_attr = f' stroke-dasharray="{dash}"' if dash else ''
    return f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{color}" stroke-width="{width}"{d_attr}/>'


def _text(x, y, s, color=C_INK, size=12.5, anchor='start', bold=False, halo=False):
    w = ' font-weight="bold"' if bold else ''
    h = ' paint-order="stroke" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"' if halo else ''
    return f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{color}" text-anchor="{anchor}"{w}{h}>{escape(s)}</text>'


def _panel(x, y, w, h, title='', title_color=C_INK, fill='#fbfdff'):
    parts = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="{fill}" stroke="{C_BORDER}" stroke-width="1.1"/>']
    if title:
        parts.append(_text(x + 12, y + 21, title, title_color, 13.5, 'start', True))
    return '\n    '.join(parts)


def _axes(ox, oy, xlen, ylen, xlabel='x', ylabel='y', y_down=False):
    # ox, oy 为原点；y轴默认向上为正
    x2 = ox + xlen
    y2 = oy + ylen if y_down else oy - ylen
    parts = [
        _arrow(ox - 12, oy, x2, oy, 'slate', width=1.8),
        _arrow(ox, oy + (12 if not y_down else -12), ox, y2, 'slate', width=1.8),
        _text(x2 + 6, oy + 4, xlabel, C_SLATE, 12.5, 'start', True),
        _text(ox - 6, y2 - 6 if not y_down else y2 + 14, ylabel, C_SLATE, 12.5, 'end', True),
        _text(ox - 8, oy + 15, 'O', C_MUTED, 12, 'end'),
    ]
    return '\n    '.join(parts)


def _spring_h(x1, x2, y, coils=7, amp=8, color=C_BLUE, width=2.2):
    # 水平弹簧
    lead = 10
    span = (x2 - x1) - 2 * lead
    pts = [(x1, y), (x1 + lead, y)]
    step = span / (coils * 2)
    for i in range(coils * 2):
        px = x1 + lead + (i + 0.5) * step
        py = y + (amp if i % 2 == 0 else -amp)
        pts.append((px, py))
    pts.append((x2 - lead, y))
    pts.append((x2, y))
    pstr = ' '.join(f'{px:.1f},{py:.1f}' for px, py in pts)
    return f'<polyline points="{pstr}" fill="none" stroke="{color}" stroke-width="{width}" stroke-linejoin="round"/>'


def _spring_v(x, y1, y2, coils=7, amp=8, color=C_BLUE, width=2.2):
    # 竖直弹簧（y1 到 y2，支持任意方向）
    sgn = 1 if y2 >= y1 else -1
    lead = 10 * sgn
    span = (y2 - y1) - 2 * lead
    pts = [(x, y1), (x, y1 + lead)]
    step = span / (coils * 2)
    for i in range(coils * 2):
        py = y1 + lead + (i + 0.5) * step
        px = x + (amp if i % 2 == 0 else -amp)
        pts.append((px, py))
    pts.append((x, y2 - lead))
    pts.append((x, y2))
    pstr = ' '.join(f'{px:.1f},{py:.1f}' for px, py in pts)
    return f'<polyline points="{pstr}" fill="none" stroke="{color}" stroke-width="{width}" stroke-linejoin="round"/>'


def _hatch_wall_h(x1, x2, y, down=True):
    lines = [_line(x1, y, x2, y, C_INK, 2.2)]
    dy = 7 if down else -7
    for px in range(int(x1) + 4, int(x2), 10):
        lines.append(_line(px, y, px - 5, y + dy, C_MUTED, 1.1))
    return '\n    '.join(lines)


def _hatch_wall_v(x, y1, y2, left=True):
    lines = [_line(x, y1, x, y2, C_INK, 2.2)]
    dx = -7 if left else 7
    for py in range(int(y1) + 4, int(y2), 10):
        lines.append(_line(x, py, x + dx, py + 5, C_MUTED, 1.1))
    return '\n    '.join(lines)


def _resistor(cx, cy, horiz=True, label='R', color=C_INK, fill='#ffffff'):
    if horiz:
        return (
            f'<rect x="{cx - 22}" y="{cy - 9}" width="44" height="18" rx="3" fill="{fill}" stroke="{color}" stroke-width="2"/>'
            + _text(cx, cy + 4.5, label, color, 12, 'middle', True)
        )
    return (
        f'<rect x="{cx - 9}" y="{cy - 22}" width="18" height="44" rx="3" fill="{fill}" stroke="{color}" stroke-width="2"/>'
        + _text(cx + 15, cy + 4, label, color, 12, 'start', True)
    )


def _capacitor(cx, cy, horiz=True, label='C', color=C_BLUE):
    if horiz:
        return '\n    '.join([
            f'<rect x="{cx - 5}" y="{cy - 15}" width="10" height="30" fill="{C_CARD}"/>',
            _line(cx - 5, cy - 15, cx - 5, cy + 15, color, 2.6),
            _line(cx + 5, cy - 15, cx + 5, cy + 15, color, 2.6),
            _text(cx, cy - 20, label, color, 12, 'middle', True),
        ])
    return '\n    '.join([
        f'<rect x="{cx - 15}" y="{cy - 5}" width="30" height="10" fill="{C_CARD}"/>',
        _line(cx - 15, cy - 5, cx + 15, cy - 5, color, 2.6),
        _line(cx - 15, cy + 5, cx + 15, cy + 5, color, 2.6),
        _text(cx + 20, cy + 4, label, color, 12, 'start', True),
    ])


def _battery(cx, cy, horiz=True, label='E,r', color=C_INK):
    if horiz:
        # 左正（长线）右负（短粗线）
        return '\n    '.join([
            f'<rect x="{cx - 6}" y="{cy - 15}" width="12" height="30" fill="{C_CARD}"/>',
            _line(cx - 4, cy - 15, cx - 4, cy + 15, color, 2.2),
            _line(cx + 4, cy - 8, cx + 4, cy + 8, color, 3.6),
            _text(cx, cy - 20, label, color, 12, 'middle', True),
        ])
    return '\n    '.join([
        f'<rect x="{cx - 15}" y="{cy - 6}" width="30" height="12" fill="{C_CARD}"/>',
        _line(cx - 15, cy - 4, cx + 15, cy - 4, color, 2.2),
        _line(cx - 8, cy + 4, cx + 8, cy + 4, color, 3.6),
        _text(cx + 20, cy + 4, label, color, 12, 'start', True),
    ])


def _inductor(cx, cy, horiz=True, label='L', color=C_TEAL):
    if horiz:
        d = f'M {cx-24} {cy} ' + ' '.join(
            f'A 6 8 0 0 1 {cx - 24 + (i + 1) * 12} {cy}' for i in range(4)
        )
        return (
            f'<rect x="{cx - 24}" y="{cy - 9}" width="48" height="14" fill="{C_CARD}"/>'
            f'<path d="{d}" fill="none" stroke="{color}" stroke-width="2.4"/>'
            + _text(cx, cy - 13, label, color, 12, 'middle', True)
        )
    d = f'M {cx} {cy-24} ' + ' '.join(
        f'A 8 6 0 0 1 {cx} {cy - 24 + (i + 1) * 12}' for i in range(4)
    )
    return (
        f'<rect x="{cx - 9}" y="{cy - 24}" width="14" height="48" fill="{C_CARD}"/>'
        f'<path d="{d}" fill="none" stroke="{color}" stroke-width="2.4"/>'
        + _text(cx + 14, cy + 4, label, color, 12, 'start', True)
    )


def _meter(cx, cy, kind='V', color=C_BLUE):
    return (
        f'<circle cx="{cx}" cy="{cy}" r="14" fill="#ffffff" stroke="{color}" stroke-width="2.2"/>'
        + _text(cx, cy + 4.5, kind, color, 13, 'middle', True)
    )


def _bulb(cx, cy, label='L', color=C_ORANGE, lit=False):
    fill = '#fef3c7' if lit else '#ffffff'
    return '\n    '.join([
        f'<circle cx="{cx}" cy="{cy}" r="14" fill="{fill}" stroke="{color}" stroke-width="2"/>',
        _line(cx - 9, cy - 9, cx + 9, cy + 9, color, 1.6),
        _line(cx - 9, cy + 9, cx + 9, cy - 9, color, 1.6),
        _text(cx, cy + 28, label, color, 12, 'middle', True),
    ])


def _bfield(x1, y1, x2, y2, kind='x', step=36, color='#94a3b8'):
    items = []
    for gx in range(int(x1), int(x2) + 1, step):
        for gy in range(int(y1), int(y2) + 1, step):
            if kind == 'x':
                items.append(f'<text x="{gx}" y="{gy + 5}" font-size="14" fill="{color}" text-anchor="middle" font-weight="bold">×</text>')
            else:
                items.append(f'<circle cx="{gx}" cy="{gy}" r="2.6" fill="{color}"/>')
    return '\n    '.join(items)


def _charge(cx, cy, sign='+', label='', r=12):
    col = C_RED if sign == '+' else C_BLUE
    bg = C_RED_BG if sign == '+' else C_BLUE_BG
    out = [
        f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{bg}" stroke="{col}" stroke-width="2"/>',
        _text(cx, cy + 4.5, sign, col, 14, 'middle', True),
    ]
    if label:
        out.append(_text(cx, cy + r + 15, label, col, 12, 'middle', True))
    return '\n    '.join(out)


def _polyline(pts, color=C_BLUE, width=2.6, dash=''):
    pstr = ' '.join(f'{x:.1f},{y:.1f}' for x, y in pts)
    d_attr = f' stroke-dasharray="{dash}"' if dash else ''
    return f'<polyline points="{pstr}" fill="none" stroke="{color}" stroke-width="{width}"{d_attr}/>'


# ===========================================================================
# 一、力学 MECH（25 课）
# ===========================================================================

def _mech_0001():
    # 同起终点直线位移矢量 vs 曲线路程几何对比
    body = '\n    '.join([
        _panel(26, 66, 396, 254, '平面运动轨迹：路程 s 与位移 Δx 对比'),
        _axes(62, 290, 330, 185, 'x', 'y'),
        # 曲线轨迹 A -> B
        '<path d="M 105 250 C 125 115, 235 110, 260 195 S 335 245, 360 140" fill="none" stroke="#bd5d15" stroke-width="3"/>',
        # 直线位移矢量 A -> B
        _arrow(105, 250, 355, 142, 'blue', width=3.0),
        '<circle cx="105" cy="250" r="5" fill="#173047"/>',
        '<circle cx="360" cy="140" r="5" fill="#173047"/>',
        _text(98, 268, '起点 A', C_INK, 12.5, 'middle', True),
        _text(364, 130, '终点 B', C_INK, 12.5, 'middle', True),
        _text(215, 126, '实际轨迹长度 = 路程 s (标量)', C_ORANGE, 12.5, 'middle', True),
        _text(245, 215, '有向线段 = 位移 Δx (矢量)', C_BLUE, 12.5, 'middle', True),
        # 往返特例对比面板
        _panel(434, 66, 220, 254, '几何不等式与特例'),
        _text(448, 112, '1. 一般情形：s ≥ |Δx|', C_INK, 13, 'start', True),
        _text(448, 136, '仅单向直线运动时取等号', C_MUTED, 12),
        _line(454, 175, 626, 175, C_GRID, 2),
        _arrow(464, 168, 614, 168, 'orange', width=2.2),
        _arrow(614, 184, 520, 184, 'teal', width=2.2),
        _text(540, 158, '先右行 d₁', C_ORANGE, 12, 'middle'),
        _text(566, 202, '折返 d₂', C_TEAL, 12, 'middle'),
        _text(448, 234, '2. 往返折线运动：', C_INK, 12.5, 'start', True),
        _text(448, 256, '路程 s = d₁ + d₂ (只增不减)', C_ORANGE, 12),
        _text(448, 278, '位移 Δx = d₁ − d₂ (可为零)', C_BLUE, 12),
        _text(448, 304, '平均速度看 Δx/Δt，非 s/Δt', C_RED, 12, 'start', True),
    ])
    return _frame('PHY-MECH-0001', '位移与路程的几何对比', '矢量与标量',
                  body, '位移是从初位置指向末位置的有向线段；路程是轨迹总长度，总有 s ≥ |Δx|。')


def _mech_0002():
    # v 与 a 同向加速/反向减速及 Δv=v₂-v₁ 矢量作差
    body = '\n    '.join([
        _panel(26, 66, 304, 254, '一维判据：v 与 a 同向/反向'),
        # 同向加速
        _text(42, 112, '① 同向加速（速率增大）', C_TEAL, 13, 'start', True),
        '<rect x="44" y="132" width="38" height="24" rx="4" fill="#d1fae5" stroke="#087f80" stroke-width="1.8"/>',
        _text(63, 148.5, 'm', C_TEAL, 12.5, 'middle', True),
        _arrow(86, 144, 170, 144, 'blue', width=2.6),
        _text(130, 134, 'v (向右)', C_BLUE, 12, 'middle', True),
        _arrow(86, 162, 150, 162, 'teal', width=2.6),
        _text(122, 179, 'a (同向)', C_TEAL, 12, 'middle', True),
        _text(195, 152, '例：v=-5, a=-2', C_INK, 12, 'start', True),
        _text(195, 172, 'a<0 照样加速!', C_TEAL, 12, 'start', True),
        # 反向减速
        _line(40, 196, 314, 196, C_BORDER, 1),
        _text(42, 222, '② 反向减速（速率减小）', C_RED, 13, 'start', True),
        '<rect x="44" y="242" width="38" height="24" rx="4" fill="#fee2e2" stroke="#b04437" stroke-width="1.8"/>',
        _text(63, 258.5, 'm', C_RED, 12.5, 'middle', True),
        _arrow(86, 254, 170, 254, 'blue', width=2.6),
        _text(130, 244, 'v (向右)', C_BLUE, 12, 'middle', True),
        _arrow(150, 274, 88, 274, 'red', width=2.6),
        _text(122, 293, 'a (反向)', C_RED, 12, 'middle', True),
        _text(195, 260, 'v·a < 0 必减速', C_RED, 12, 'start', True),
        _text(195, 282, '与正方向无关', C_MUTED, 12),

        _panel(342, 66, 312, 254, '矢量作差：Δv = v₂ − v₁（共起点）'),
        # 起点 O(405, 210), v1 -> (545, 210), v2 -> (475, 118)
        '<circle cx="405" cy="220" r="4" fill="#173047"/>',
        _text(392, 226, 'O', C_INK, 12.5, 'end', True),
        _arrow(405, 220, 560, 220, 'blue', width=2.8),
        _text(490, 240, '初速度 v₁', C_BLUE, 12.5, 'middle', True),
        _arrow(405, 220, 480, 118, 'teal', width=2.8),
        _text(424, 158, '末速度 v₂', C_TEAL, 12.5, 'end', True),
        # Δv 从 v1 箭头端指向 v2 箭头端
        _arrow(560, 220, 483, 121, 'red', width=3.0),
        _text(536, 162, 'Δv = v₂ − v₁', C_RED, 13, 'start', True),
        _text(536, 182, 'a 方向 ≡ Δv 方向', C_RED, 12, 'start', True),
        _text(358, 278, '口诀：两矢量共起点，Δv 从初端指向末端', C_INK, 12, 'start', True),
        _text(358, 300, '加速度定义式 a = Δv/Δt 始终矢量共线', C_MUTED, 12),
    ])
    return _frame('PHY-MECH-0002', '变速方向判据与 Δv 矢量作差', '加速度与速度方向',
                  body, '速率增减看 v 与 a 是否同向，不看 a 正负；a 的方向始终与速度变化量 Δv = v₂ − v₁ 相同。')


def _mech_0004():
    # 六段纸带逐差 Δx=aT² 与 v-t 图像斜率面积对应图
    # 左侧：纸带与逐差算式；右侧：v-t 阶梯面积/斜率图
    xs = [56, 84, 120, 166, 222, 288, 364]  # 间距 28, 36, 46, 56, 66, 76 (约等差)
    tape_items = [
        '<rect x="40" y="106" width="346" height="46" rx="4" fill="#fffbeb" stroke="#bd5d15" stroke-width="1.6"/>',
    ]
    for i, px in enumerate(xs):
        tape_items.append(f'<circle cx="{px}" cy="129" r="3.4" fill="#173047"/>')
        tape_items.append(_text(px, 99, f'P{i}', C_INK, 12, 'middle', True))
        if i < len(xs) - 1:
            mx = (px + xs[i + 1]) / 2
            tape_items.append(_line(px, 158, xs[i + 1], 158, C_BLUE, 1.2))
            tape_items.append(_text(mx, 174, f'x{i+1}', C_BLUE, 12, 'middle', True))

    body = '\n    '.join([
        _panel(26, 66, 376, 254, '六段纸带逐差法（等时间间隔 T）'),
        *tape_items,
        '<rect x="40" y="190" width="348" height="118" rx="6" fill="#eff6ff" stroke="#bfdbfe"/>',
        _text(52, 214, '为什么不能相邻作差再平均？（中间项 x₂~x₅ 全抵消！）', C_RED, 12, 'start', True),
        _text(52, 238, '正确做法（三段一组错位相减）：', C_INK, 12.5, 'start', True),
        _text(52, 262, 'x₄ − x₁ = 3aT²， x₅ − x₂ = 3aT²， x₆ − x₃ = 3aT²', C_BLUE, 12, 'start', True),
        _text(52, 288, 'a = [(x₄+x₅+x₆) − (x₁+x₂+x₃)] / (9T²)', C_TEAL, 12.5, 'start', True),

        _panel(414, 66, 240, 254, 'v-t 图像：斜率与面积'),
        _axes(446, 278, 190, 170, 't', 'v'),
        '<polygon points="446,248 596,138 596,278 446,278" fill="#dbeafe" fill-opacity="0.65"/>',
        _line(446, 248, 608, 129, C_BLUE, 2.8),
        _line(596, 138, 596, 278, C_BLUE, 1.4, '4,3'),
        _text(535, 160, '斜率 k = a', C_RED, 12.5, 'start', True),
        _text(522, 232, '面积 S = x', C_BLUE, 12.5, 'middle', True),
        _text(446, 298, '中点时刻瞬时速度 v(T/2) = 平均速度', C_TEAL, 12, 'start', True),
    ])
    return _frame('PHY-MECH-0004', '纸带六段逐差与 v-t 图像对应', '匀变速推论',
                  body, '逐差法利用 6 段数据：a=[(x₄+x₅+x₆)−(x₁+x₂+x₃)]/(9T²)；v-t 斜率为 a，面积为 x。')


def _mech_0007():
    # 规范受力分析四步序与假设法判挤压弹力示意
    body = '\n    '.join([
        _panel(26, 66, 308, 254, '受力分析规范四步操作序'),
        '<rect x="42" y="102" width="276" height="40" rx="6" fill="#eff6ff" stroke="#1268b3"/>',
        _text(54, 126, '① 明确研究对象（隔离画轮廓）', C_BLUE, 12.5, 'start', True),
        _arrow(180, 142, 180, 155, 'blue', width=2),
        '<rect x="42" y="158" width="276" height="40" rx="6" fill="#ecfdf5" stroke="#087f80"/>',
        _text(54, 182, '② 一重二弹三摩擦（按序排查接触面）', C_TEAL, 12.5, 'start', True),
        _arrow(180, 198, 180, 211, 'teal', width=2),
        '<rect x="42" y="214" width="276" height="40" rx="6" fill="#fff7ed" stroke="#bd5d15"/>',
        _text(54, 238, '③ 找施力物体（杜绝“无中生有”冲力）', C_ORANGE, 12.5, 'start', True),
        _arrow(180, 254, 180, 267, 'orange', width=2),
        '<rect x="42" y="270" width="276" height="40" rx="6" fill="#f5f3ff" stroke="#6d28d9"/>',
        _text(54, 294, '④ 结合运动状态检验（平衡或 F合=ma）', C_PURPLE, 12.5, 'start', True),

        _panel(346, 66, 308, 254, '假设法判定接触挤压弹力（有无判断）'),
        # 竖直墙+光滑水平面上的小球
        _hatch_wall_v(388, 118, 238, left=True),
        _hatch_wall_h(388, 560, 238, down=True),
        '<circle cx="422" cy="204" r="34" fill="#dbeafe" stroke="#1268b3" stroke-width="2.2"/>',
        _text(422, 209, '静止球', C_INK, 12.5, 'middle', True),
        _arrow(422, 204, 422, 262, 'red', width=2.4),
        _text(432, 260, 'mg', C_RED, 12.5, 'start', True),
        _arrow(422, 204, 422, 145, 'teal', width=2.4),
        _text(432, 152, 'N地', C_TEAL, 12.5, 'start', True),
        _arrow(388, 204, 466, 204, 'gray', width=2, dash='4,3'),
        _text(472, 208, 'N墙 = 0 ?', C_RED, 12.5, 'start', True),
        '<rect x="364" y="252" width="272" height="56" rx="6" fill="#fef2f2" stroke="#fecaca"/>',
        _text(374, 274, '假设撤去左侧竖直墙：小球仍保持静止', C_INK, 12, 'start', True),
        _text(374, 295, '→ 不发生挤压形变，故 N墙 = 0（非接触即有力）', C_RED, 12, 'start', True),
    ])
    return _frame('PHY-MECH-0007', '受力分析四步序与假设法判弹力', '力学建模基础',
                  body, '先找研究对象，按“重→弹→摩”排查；怀疑某弹力是否存在时，可用“假设撤去法”看状态是否改变。')


def _mech_0008():
    # 弹簧原长 L₀ 与形变量 Δx=|l-l₀| 及 F-x 线性图
    body = '\n    '.join([
        _panel(26, 66, 316, 254, '弹簧原长 L₀ 与形变量 Δx = |l − l₀|'),
        # 顶梁
        _hatch_wall_h(50, 320, 102, down=False),
        # 1. 原长
        _spring_v(96, 102, 184, coils=6, amp=7, color=C_MUTED),
        _line(115, 184, 312, 184, C_MUTED, 1.2, '4,3'),
        _text(96, 210, '原长 l₀', C_MUTED, 12, 'middle', True),
        _text(96, 228, '(F=0)', C_MUTED, 12, 'middle'),
        # 2. 拉伸 l > l0
        _spring_v(192, 102, 232, coils=6, amp=7, color=C_BLUE),
        '<rect x="176" y="232" width="32" height="24" rx="4" fill="#dbeafe" stroke="#1268b3" stroke-width="1.8"/>',
        _text(192, 248, 'm', C_BLUE, 12, 'middle', True),
        _arrow(222, 184, 222, 232, 'red', width=1.8, double=True),
        _text(228, 212, 'Δx=l−l₀', C_RED, 12, 'start', True),
        # 3. 压缩 l < l0
        _spring_v(284, 102, 148, coils=6, amp=7, color=C_TEAL),
        '<rect x="268" y="148" width="32" height="20" rx="4" fill="#d1fae5" stroke="#087f80" stroke-width="1.8"/>',
        _text(284, 162, '推', C_TEAL, 12, 'middle', True),
        _arrow(308, 148, 308, 184, 'teal', width=1.8, double=True),
        _text(312, 168, 'Δx', C_TEAL, 12, 'start', True),
        _text(40, 286, '注意：Δx 是相对原长的形变量，', C_INK, 12, 'start', True),
        _text(40, 305, '不是弹簧总长度 l !', C_RED, 12, 'start', True),

        _panel(354, 66, 300, 254, 'F-x 线性关系与劲度系数 k'),
        _axes(400, 272, 206, 154, 'Δx', 'F'),
        _line(400, 272, 575, 134, C_BLUE, 2.8),
        # 超限弯曲虚线
        '<path d="M 575 134 Q 605 118, 622 126" fill="none" stroke="#b04437" stroke-width="2.2" stroke-dasharray="5,3"/>',
        _line(575, 134, 575, 272, C_MUTED, 1.2, '4,3'),
        _text(575, 288, '弹性限度', C_RED, 12, 'middle'),
        # 另一条 F-l 不从原点出发示意
        _line(446, 272, 598, 152, C_ORANGE, 2.2, '6,3'),
        _text(446, 288, 'l₀', C_ORANGE, 12, 'middle', True),
        _text(470, 166, '斜率 k = ΔF/Δx', C_BLUE, 12.5, 'start', True),
        _text(508, 228, 'F-l 不过原点(截距 l₀)', C_ORANGE, 12, 'start', True),
    ])
    return _frame('PHY-MECH-0008', '胡克定律 F = kΔx 与 F-x 图像', '弹力与弹簧',
                  body, '在弹性限度内 F = k|l − l₀|；斜率 k = ΔF/Δx 由弹簧自身决定，F-l 图像横截距等于原长 l₀。')


def _mech_0013():
    # 受力分析 ⇄ F_合=ma ⇄ 运动学 双向闭环图
    body = '\n    '.join([
        _panel(26, 66, 628, 254, '动力学解题唯一桥梁：受力 ⇄ 加速度 a ⇄ 运动'),
        # 左盒：受力分析
        '<rect x="44" y="128" width="164" height="128" rx="10" fill="#fef2f2" stroke="#b04437" stroke-width="2"/>',
        _text(126, 156, '受力分析端', C_RED, 14, 'middle', True),
        _text(126, 182, '• 隔离对象画力图', C_INK, 12, 'middle'),
        _text(126, 204, '• 正交分解求 ∑Fx, ∑Fy', C_INK, 12, 'middle'),
        _text(126, 226, '• 得出合外力 F合', C_RED, 12, 'middle', True),
        # 中盒：牛顿第二定律桥梁
        '<rect x="262" y="138" width="156" height="108" rx="12" fill="#eff6ff" stroke="#1268b3" stroke-width="2.4"/>',
        _text(340, 168, '牛顿第二定律', C_BLUE, 14, 'middle', True),
        _text(340, 198, 'F合 = m a', C_BLUE, 16, 'middle', True),
        _text(340, 224, '矢量性 · 瞬时性 · 同向性', C_MUTED, 12, 'middle'),
        # 右盒：运动学
        '<rect x="472" y="128" width="164" height="128" rx="10" fill="#ecfdf5" stroke="#087f80" stroke-width="2"/>',
        _text(554, 156, '运动学端', C_TEAL, 14, 'middle', True),
        _text(554, 182, '• v = v₀ + at', C_INK, 12, 'middle'),
        _text(554, 204, '• x = v₀t + ½at²', C_INK, 12, 'middle'),
        _text(554, 226, '• v² − v₀² = 2ax', C_TEAL, 12, 'middle', True),
        # 双向路径箭头
        _arrow(210, 162, 260, 162, 'red', width=2.6),
        _arrow(420, 162, 470, 162, 'blue', width=2.6),
        _text(340, 114, '路径一（正推）：已知受力 → 求 a → 求运动量', C_BLUE, 12.5, 'middle', True),
        _arrow(470, 222, 420, 222, 'teal', width=2.6),
        _arrow(260, 222, 210, 222, 'orange', width=2.6),
        _text(340, 286, '路径二（反推）：已知运动轨迹/图像 → 求 a → 求未知力', C_ORANGE, 12.5, 'middle', True),
        _text(340, 306, '多过程衔接口诀：前一过程末速度 = 后一过程初速度', C_MUTED, 12, 'middle'),
    ])
    return _frame('PHY-MECH-0013', '受力—运动双向闭环模型', '牛顿第二定律',
                  body, '加速度 a 是连接受力端与运动端的唯一桥梁；多过程切换时，优先抓速度衔接与受力突变点。')


def _mech_0014():
    # 整体法内力抵消与叠放体静摩擦临界隔离受力图
    body = '\n    '.join([
        _panel(26, 66, 306, 254, '① 先整体法：内力成对抵消求共加速 a'),
        _hatch_wall_h(44, 314, 226, down=True),
        '<rect x="110" y="178" width="120" height="46" rx="5" fill="#e2e8f0" stroke="#334155" stroke-width="2"/>',
        _text(170, 206, 'M (下方)', C_INK, 12.5, 'middle', True),
        '<rect x="132" y="140" width="76" height="38" rx="5" fill="#dbeafe" stroke="#1268b3" stroke-width="2"/>',
        _text(170, 163, 'm (上方)', C_BLUE, 12.5, 'middle', True),
        # 外力 F 作用在 M 或 m 上（以拉 M 为例）
        _arrow(230, 201, 294, 201, 'red', width=2.6),
        _text(276, 190, 'F', C_RED, 13, 'middle', True),
        # 虚线框整体
        '<rect x="102" y="132" width="136" height="98" rx="8" fill="none" stroke="#6d28d9" stroke-width="1.8" stroke-dasharray="6,4"/>',
        _text(170, 122, '整体 (M+m)：内力 f 抵消', C_PURPLE, 12, 'middle', True),
        _text(44, 260, '先假设一起加速：a共 = (F − f地) / (M + m)', C_INK, 12, 'start', True),
        _text(44, 282, '光滑地面时 f地 = 0 → a共 = F / (M + m)', C_MUTED, 12),

        _panel(344, 66, 310, 254, '② 再隔离薄弱块：检验静摩擦上限 f ≤ μ₁mg'),
        # 隔离 m
        '<rect x="440" y="114" width="90" height="44" rx="6" fill="#dbeafe" stroke="#1268b3" stroke-width="2"/>',
        _text(485, 141, '隔离 m', C_BLUE, 13, 'middle', True),
        _arrow(485, 158, 548, 158, 'teal', width=2.6),
        _text(552, 162, 'f静 = m a共', C_TEAL, 12.5, 'start', True),
        # 隔离 M
        '<rect x="424" y="182" width="124" height="44" rx="6" fill="#e2e8f0" stroke="#334155" stroke-width="2"/>',
        _text(486, 209, '隔离 M', C_INK, 13, 'middle', True),
        _arrow(486, 182, 424, 182, 'orange', width=2.4),
        _text(418, 186, "f静'", C_ORANGE, 12.5, 'end', True),
        _arrow(548, 204, 610, 204, 'red', width=2.6),
        _text(614, 208, 'F', C_RED, 13, 'start', True),
        '<rect x="362" y="244" width="274" height="62" rx="6" fill="#fef2f2" stroke="#fecaca"/>',
        _text(374, 266, '临界条件：f静 = m·a共 ≤ fmax = μ₁mg', C_RED, 12.5, 'start', True),
        _text(374, 288, '→ 临界加速度 a临 = μ₁g，临界 F临 = μ₁(M+m)g', C_INK, 12, 'start', True),
    ])
    return _frame('PHY-MECH-0014', '整体法与隔离法检验叠放临界', '连接体问题',
                  body, '先整体假设共动算出 a共，再隔离无外力直拉的物块，验算静摩擦是否超过 μ₁N。')


def _mech_0015():
    # 升降机四象限（a向上超重 / a向下失重 / a=g完全失重）视重对比
    cards = [
        (30, 96, 148, 212, '静止或匀速', 'a_y = 0', 'N = mg', '正常视重', C_SLATE, '#f8fafc', 190),
        (188, 96, 148, 212, '向上加速 / 向下减速', 'a_y 向上 (+)', 'N = m(g + a) > mg', '超重状态', C_RED, C_RED_BG, 175),
        (346, 96, 148, 212, '向下加速 / 向上减速', 'a_y 向下 (−)', 'N = m(g − a) < mg', '失重状态', C_BLUE, C_BLUE_BG, 190),
        (504, 96, 148, 212, '自由落体 / 竖直抛', 'a_y = g 向下', 'N = 0', '完全失重', C_TEAL, C_TEAL_BG, 190),
    ]
    panels = []
    for x, y, w, h, head, acc, n_eq, tag, col, bg, box_y in cards:
        panels.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="{bg}" stroke="{col}" stroke-width="1.5"/>')
        panels.append(_text(x + w / 2, y + 22, head, col, 12, 'middle', True))
        panels.append(_text(x + w / 2, y + 42, acc, C_INK, 12, 'middle'))
        # 简易电梯框与物块
        panels.append(f'<rect x="{x + 36}" y="{y + 56}" width="76" height="82" rx="4" fill="#ffffff" stroke="{C_SLATE}" stroke-width="1.5"/>')
        panels.append(f'<rect x="{x + 56}" y="{y + 104}" width="36" height="28" rx="3" fill="#dbeafe" stroke="{col}" stroke-width="1.5"/>')
        panels.append(_text(x + 74, y + 122, 'm', C_INK, 12, 'middle', True))
        # 力箭头
        panels.append(_arrow(x + 74, y + 132, x + 74, y + 162, 'red', width=2))
        if n_eq != 'N = 0':
            n_top = y + 66 if '>' in n_eq else (y + 84 if '<' in n_eq else y + 76)
            panels.append(_arrow(x + 74, y + 104, x + 74, n_top, 'teal', width=2.2))
        if '向上' in acc:
            panels.append(_arrow(x + 122, y + 115, x + 122, y + 75, 'red', width=2.2))
            panels.append(_text(x + 122, y + 70, 'a', C_RED, 12, 'middle', True))
        elif '向下' in acc or 'g' in acc:
            panels.append(_arrow(x + 122, y + 75, x + 122, y + 115, 'blue', width=2.2))
            panels.append(_text(x + 122, y + 130, 'a', C_BLUE, 12, 'middle', True))
        panels.append(_text(x + w / 2, y + 180, n_eq, col, 12.5, 'middle', True))
        panels.append(_text(x + w / 2, y + 200, tag, col, 12.5, 'middle', True))

    body = '\n    '.join([
        _text(340, 78, '核心公式：N − mg = m a_y（重力 mg 本身从未改变，改变的是支持力/拉力 N）', C_INK, 13, 'middle', True),
        *panels,
    ])
    return _frame('PHY-MECH-0015', '超重、失重与完全失重四象限对比', '视重与加速度',
                  body, '超重或失重只看竖直加速度 a_y 方向，不看速度方向；a_y = g 向下时 N = 0（完全失重）。')


def _mech_0016():
    # 轻绳剪断突变 vs 轻弹簧弹力瞬间不变对比图
    body = '\n    '.join([
        _panel(26, 66, 308, 254, '轻绳 / 刚性杆 / 支撑面：形变极微 → 可突变'),
        _hatch_wall_h(60, 290, 106, down=False),
        # 绳+球+剪刀断口
        _line(110, 106, 110, 178, C_INK, 2.2),
        _line(110, 106, 175, 178, C_RED, 2.2, '4,3'),
        _text(162, 136, '剪断!', C_RED, 12.5, 'start', True),
        '<circle cx="110" cy="196" r="18" fill="#dbeafe" stroke="#1268b3" stroke-width="2"/>',
        _text(110, 201, 'm', C_BLUE, 13, 'middle', True),
        _arrow(110, 214, 110, 260, 'red', width=2.4),
        _text(122, 248, 'mg', C_RED, 12.5, 'start', True),
        _text(170, 185, '剪断斜绳瞬间：', C_INK, 12.5, 'start', True),
        _text(170, 206, '• T斜 立刻降为 0', C_RED, 12, 'start', True),
        _text(170, 227, '• 竖直绳 T竖 突变为 mg', C_BLUE, 12, 'start', True),
        _text(44, 286, '原因：微小形变恢复只需极短时间，弹力瞬间跳变', C_MUTED, 12),

        _panel(346, 66, 308, 254, '轻弹簧 / 橡皮筋：宏观大形变 → 瞬间不变'),
        _hatch_wall_h(380, 620, 106, down=False),
        # 剪断上绳瞬间，弹簧和下方物块受力不变
        _line(430, 106, 430, 138, C_RED, 2.2, '4,3'),
        _text(440, 128, '剪断上绳', C_RED, 12, 'start', True),
        '<rect x="412" y="138" width="36" height="24" rx="4" fill="#fee2e2" stroke="#b04437" stroke-width="1.8"/>',
        _text(430, 155, 'A(m)', C_RED, 12, 'middle', True),
        _spring_v(430, 162, 222, coils=5, amp=7, color=C_TEAL),
        '<rect x="412" y="222" width="36" height="24" rx="4" fill="#d1fae5" stroke="#087f80" stroke-width="1.8"/>',
        _text(430, 239, 'B(m)', C_TEAL, 12, 'middle', True),
        _text(485, 152, 'A 瞬间：受 mg + F弹(向下)', C_RED, 12, 'start', True),
        _text(485, 174, '→ a_A = (mg + mg)/m = 2g', C_RED, 12.5, 'start', True),
        _text(485, 212, 'B 瞬间：弹簧形变来不及变', C_TEAL, 12, 'start', True),
        _text(485, 234, '→ F弹 保持 mg，a_B = 0 !', C_TEAL, 12.5, 'start', True),
        _text(364, 286, '口诀：剪绳瞬间弹簧弹力看剪断前平衡值', C_INK, 12, 'start', True),
    ])
    return _frame('PHY-MECH-0016', '瞬时突变对比：轻绳突变 vs 弹簧不变', '瞬时加速度',
                  body, '轻绳、刚性杆与支撑面形变量极微，剪断瞬间弹力可突变；弹簧有明显宏观形变，瞬间弹力保持不变。')


def _mech_0017():
    # 曲线轨迹切线速度与凹侧合力夹角（锐角加速/钝角减速）
    body = '\n    '.join([
        _panel(26, 66, 396, 254, '曲线运动：“先选点、看凹侧、判夹角”'),
        '<path d="M 62 268 Q 210 92, 386 244" fill="none" stroke="#173047" stroke-width="3"/>',
        # A 点（上坡段，钝角减速）
        '<circle cx="132" cy="186" r="5" fill="#b04437"/>',
        _arrow(132, 186, 198, 126, 'blue', width=2.6),
        _text(200, 124, 'v_A (切线)', C_BLUE, 12.5, 'start', True),
        _arrow(132, 186, 154, 256, 'red', width=2.6),
        _text(162, 252, 'F_A (指向凹侧)', C_RED, 12, 'start', True),
        _text(112, 206, 'θ>90°', C_RED, 12, 'end', True),
        # B 点（下坡段，锐角加速）
        '<circle cx="304" cy="180" r="5" fill="#087f80"/>',
        _arrow(304, 180, 368, 224, 'blue', width=2.6),
        _text(370, 228, 'v_B', C_BLUE, 12.5, 'start', True),
        _arrow(304, 180, 286, 252, 'teal', width=2.6),
        _text(278, 266, 'F_B (凹侧)', C_TEAL, 12, 'middle', True),
        _text(320, 214, 'θ<90°', C_TEAL, 12, 'start', True),
        _text(220, 154, '轨迹凹侧（合力必在此侧）', C_MUTED, 12, 'middle'),

        _panel(434, 66, 220, 254, '切向与法向分解判据'),
        _text(446, 114, '1. 方向判据（轨迹夹在 v 与 F 间）：', C_INK, 12, 'start', True),
        _text(446, 138, '• 合力 F 永远指向轨迹凹侧', C_RED, 12, 'start'),
        _text(446, 160, '• F⊥ = mv²/R 仅改速度方向', C_BLUE, 12, 'start'),
        _line(446, 178, 636, 178, C_BORDER, 1),
        _text(446, 204, '2. 速率判据（看 F 与 v 夹角 θ）：', C_INK, 12, 'start', True),
        _text(446, 228, '• θ<90°：F∥ 同向 v → 加速', C_TEAL, 12, 'start', True),
        _text(446, 252, '• θ>90°：F∥ 反向 v → 减速', C_RED, 12, 'start', True),
        _text(446, 276, '• θ=90°：速率不变（圆周）', C_PURPLE, 12, 'start', True),
    ])
    return _frame('PHY-MECH-0017', '曲线轨迹凹侧与锐角加速/钝角减速', '曲线运动规律',
                  body, '轨迹夹在速度切线 v 与合力 F 之间（F 指向凹侧）；F 与 v 成锐角则加速，成钝角则减速。')


def _mech_0019():
    # 斜绳拉车速度按沿绳 v∥ 与垂直绳 v⊥ 分解几何图
    body = '\n    '.join([
        _panel(26, 66, 386, 254, '斜绳拉车：按实际效果正交分解合速度 v'),
        # 地面、小车、定滑轮、岸边墙
        _hatch_wall_h(44, 370, 272, down=True),
        _hatch_wall_v(370, 90, 272, left=False),
        # 定滑轮 (354, 120)
        '<circle cx="354" cy="120" r="14" fill="#e2e8f0" stroke="#334155" stroke-width="2"/>',
        _line(354, 120, 370, 120, C_INK, 3),
        # 小车 (140, 240)
        '<rect x="108" y="236" width="64" height="32" rx="5" fill="#dbeafe" stroke="#1268b3" stroke-width="2"/>',
        '<circle cx="122" cy="270" r="6" fill="#334155"/><circle cx="158" cy="270" r="6" fill="#334155"/>',
        _text(140, 257, '车', C_BLUE, 13, 'middle', True),
        # 绳子从 (172, 244) 到 (344, 110) 并向下拉
        _line(172, 244, 344, 110, C_ORANGE, 2.6),
        _line(368, 120, 368, 220, C_ORANGE, 2.6),
        _arrow(368, 175, 368, 215, 'orange', width=2.4),
        _text(330, 195, 'v绳', C_ORANGE, 12.5, 'end', True),
        # 在绳端 (172, 244) 分解 v车（合速度向左或向右；设向右拉动，车向右运动 v车）
        # 设为向右运动 v_车 = (172,244) -> (262,244)，沿绳分量 v∥ 指向滑轮
        _arrow(172, 244, 272, 244, 'blue', width=3.0),
        _text(276, 252, 'v车 (合速度)', C_BLUE, 12.5, 'start', True),
        # 沿绳投影：绳方向单位向量 ux=0.789, uy=-0.615, v_proj = 100*0.789 = 78.9 -> (234, 195)
        _arrow(172, 244, 234, 195, 'red', width=2.8),
        _text(204, 188, 'v∥ = v车 cosθ', C_RED, 12.5, 'end', True),
        # 垂直绳摆动分量 v⊥
        _arrow(172, 244, 210, 293, 'teal', width=2.2),
        _text(215, 298, 'v⊥', C_TEAL, 12, 'start', True),
        # 虚线构成矩形
        _line(234, 195, 272, 244, C_MUTED, 1.3, '4,3'),
        _line(210, 293, 272, 244, C_MUTED, 1.3, '4,3'),
        _text(214, 236, 'θ', C_INK, 12.5, 'start', True),

        _panel(424, 66, 230, 254, '不可伸长绳分解口诀'),
        _text(438, 114, '1. 谁是合速度？', C_BLUE, 13, 'start', True),
        _text(438, 136, '物体实际运动速度 v车 是合速度', C_INK, 12, 'start'),
        _text(438, 156, '（绝不能把 v绳 当斜边分解！）', C_RED, 12, 'start', True),
        _line(438, 174, 636, 174, C_BORDER, 1),
        _text(438, 198, '2. 沿哪两个方向分解？', C_TEAL, 13, 'start', True),
        _text(438, 220, '• 沿绳方向 v∥（伸缩绳长）', C_RED, 12, 'start'),
        _text(438, 242, '• 垂直绳方向 v⊥（绳绕轮转动）', C_TEAL, 12, 'start'),
        _text(438, 272, '3. 约束方程：v绳 = v车 cosθ', C_ORANGE, 13, 'start', True),
        _text(438, 296, '两物连同一绳时：v₁∥ = v₂∥', C_INK, 12, 'start'),
    ])
    return _frame('PHY-MECH-0019', '不可伸长绳的速度分解几何约束', '关联速度',
                  body, '物体实际合速度应分解为沿绳方向 v∥ 与垂直绳方向 v⊥；沿绳分量相等：v绳 = v物 cosθ。')


def _mech_0022():
    # 同轴转动 ω 相同 vs 皮带/齿轮传动边缘线速度 v 相同
    body = '\n    '.join([
        _panel(26, 66, 306, 254, '① 同轴刚性转动：角速度 ω 相同'),
        # 同心大小轮 (178, 185)
        '<circle cx="178" cy="186" r="76" fill="#eff6ff" stroke="#1268b3" stroke-width="2.4"/>',
        '<circle cx="178" cy="186" r="38" fill="#dbeafe" stroke="#087f80" stroke-width="2.2"/>',
        '<circle cx="178" cy="186" r="5" fill="#173047"/>',
        _line(178, 186, 254, 186, C_INK, 1.5, '4,3'),
        '<circle cx="216" cy="186" r="4" fill="#087f80"/>',
        '<circle cx="254" cy="186" r="4" fill="#1268b3"/>',
        _arrow(216, 186, 216, 152, 'teal', width=2.2),
        _text(204, 150, 'v_A', C_TEAL, 12, 'end', True),
        _arrow(254, 186, 254, 120, 'blue', width=2.5),
        _text(262, 128, 'v_B', C_BLUE, 12.5, 'start', True),
        _text(178, 174, 'r_A', C_TEAL, 12, 'middle'),
        _text(236, 202, 'r_B', C_BLUE, 12, 'middle'),
        _text(44, 286, 'ω_A = ω_B，T_A = T_B', C_INK, 12.5, 'start', True),
        _text(44, 306, 'v = ωr ∝ r，a_n = ω²r ∝ r', C_BLUE, 12.5, 'start', True),

        _panel(344, 66, 310, 254, '② 皮带/齿轮不打滑传动：线速度 v 相同'),
        # 左大轮 (432, 186, R=54), 右小轮 (582, 186, r=32)
        '<circle cx="432" cy="186" r="54" fill="#fff7ed" stroke="#bd5d15" stroke-width="2.4"/>',
        '<circle cx="582" cy="186" r="32" fill="#fef2f2" stroke="#b04437" stroke-width="2.4"/>',
        # 公切线皮带（近似切线连线）
        _line(438, 132, 586, 154, C_INK, 2.4),
        _line(438, 240, 586, 218, C_INK, 2.4),
        '<circle cx="432" cy="186" r="4" fill="#173047"/>',
        '<circle cx="582" cy="186" r="4" fill="#173047"/>',
        '<circle cx="432" cy="132" r="4" fill="#bd5d15"/>',
        '<circle cx="582" cy="154" r="4" fill="#b04437"/>',
        _arrow(432, 132, 480, 132, 'orange', width=2.4),
        _text(470, 120, 'v_C', C_ORANGE, 12, 'middle', True),
        _arrow(582, 154, 630, 154, 'red', width=2.4),
        _text(618, 142, 'v_D', C_RED, 12, 'middle', True),
        _text(432, 206, 'R', C_ORANGE, 12.5, 'middle', True),
        _text(582, 206, 'r', C_RED, 12.5, 'middle', True),
        _text(362, 286, '边缘 v_C = v_D（同皮带/啮合齿）', C_INK, 12.5, 'start', True),
        _text(362, 306, 'ω = v/r ∝ 1/r，a_n = v²/r ∝ 1/r', C_RED, 12.5, 'start', True),
    ])
    return _frame('PHY-MECH-0022', '同轴传动 ω 同 vs 皮带齿轮传动 v 同', '圆周运动约束',
                  body, '同轴刚性转动角速度 ω 相等（v ∝ r）；不打滑皮带/齿轮边缘线速度 v 相等（ω ∝ 1/r）。')


def _mech_0023():
    # 圆锥摆与水平转盘水平圆心向心力分解图
    body = '\n    '.join([
        _panel(26, 66, 306, 254, '模型一：圆锥摆（悬点 O 在水平圆心上方）'),
        _hatch_wall_h(110, 230, 98, down=False),
        _line(170, 98, 170, 240, C_MUTED, 1.4, '4,3'),
        # 水平圆轨道椭圆
        '<ellipse cx="170" cy="236" rx="72" ry="18" fill="none" stroke="#94a3b8" stroke-width="1.6" stroke-dasharray="5,4"/>',
        # 绳连小球 (242, 236)
        _line(170, 98, 242, 236, C_INK, 2.2),
        '<circle cx="242" cy="236" r="10" fill="#dbeafe" stroke="#1268b3" stroke-width="2"/>',
        _text(242, 240, 'm', C_BLUE, 12, 'middle', True),
        # 力矢：mg 向下，T 沿绳，F合 水平指向 (170, 236)
        _arrow(242, 236, 242, 294, 'red', width=2.4),
        _text(252, 290, 'mg', C_RED, 12, 'start', True),
        _arrow(242, 236, 206, 166, 'teal', width=2.5),
        _text(200, 162, 'T', C_TEAL, 12.5, 'end', True),
        _arrow(242, 236, 178, 236, 'blue', width=2.6),
        _text(208, 254, 'F合=mg tanθ', C_BLUE, 12, 'middle', True),
        _text(177, 138, 'θ', C_INK, 12, 'start', True),
        _text(40, 292, 'r = l sinθ，ω = √(g / l cosθ)', C_INK, 12, 'start', True),
        _text(40, 310, '仅由竖直高度 h = l cosθ 决定！', C_TEAL, 12, 'start', True),

        _panel(344, 66, 310, 254, '模型二：水平转盘（静摩擦提供向心力）'),
        # 转轴与圆盘
        '<ellipse cx="498" cy="212" rx="116" ry="28" fill="#f1f5f9" stroke="#334155" stroke-width="2"/>',
        _line(498, 120, 498, 260, C_INK, 2.4),
        _text(508, 134, 'ω 转轴', C_INK, 12, 'start', True),
        # 盘上物块 (572, 202)
        '<rect x="556" y="182" width="32" height="22" rx="3" fill="#fff7ed" stroke="#bd5d15" stroke-width="2"/>',
        _text(572, 198, 'm', C_ORANGE, 12, 'middle', True),
        _arrow(572, 194, 514, 194, 'blue', width=2.6),
        _text(538, 174, 'f静=mω²r', C_BLUE, 12, 'middle', True),
        _line(498, 212, 572, 212, C_MUTED, 1.4, '4,3'),
        _text(534, 228, 'r', C_MUTED, 12, 'middle', True),
        '<rect x="360" y="250" width="278" height="58" rx="6" fill="#eff6ff" stroke="#bfdbfe"/>',
        _text(372, 272, '不打滑判据：mω²r ≤ μmg → ω临 = √(μg/r)', C_BLUE, 12, 'start', True),
        _text(372, 294, '半径 r 越大，越先达到最大静摩擦而滑出！', C_RED, 12, 'start', True),
    ])
    return _frame('PHY-MECH-0023', '水平面圆周：圆锥摆与水平转盘', '向心力分解',
                  body, '水平圆周竖直合外力为零，水平合力指向水平圆心：圆锥摆 F合=mg tanθ，转盘 f静=mω²r ≤ μmg。')


def _mech_0025():
    # 万有引力分解为重力与自转向心力及高度衰减示意
    body = '\n    '.join([
        _panel(26, 66, 316, 254, '地表物体：万有引力 = 重力 + 自转向心力'),
        # 地球弧与地轴
        '<circle cx="152" cy="212" r="88" fill="#eff6ff" stroke="#1268b3" stroke-width="2.2"/>',
        _line(152, 108, 152, 310, C_INK, 1.5, '5,3'),
        _text(158, 118, '地轴', C_MUTED, 12, 'start'),
        # 纬度 φ 点 P (152 + 88*cos35°, 212 - 88*sin35°) ≈ (224, 162)
        '<circle cx="224" cy="162" r="4.5" fill="#b04437"/>',
        _line(152, 162, 224, 162, C_MUTED, 1.2, '4,3'),
        _line(152, 212, 224, 162, C_MUTED, 1.2, '4,3'),
        # 万有引力指向地心 (224,162) -> (174,197)
        _arrow(224, 162, 174, 197, 'red', width=2.8),
        _text(170, 212, 'F万(指向地心)', C_RED, 12, 'end', True),
        # 自转向心力水平指向地轴 (224,162) -> (194,162)
        _arrow(224, 162, 194, 162, 'teal', width=2.4),
        _text(218, 148, 'F向=mω²Rcosφ', C_TEAL, 12, 'start', True),
        # 重力 mg 稍偏 (224,162) -> (202,197)
        _arrow(224, 162, 202, 197, 'blue', width=2.4),
        _text(214, 198, 'mg', C_BLUE, 12, 'start', True),
        _text(40, 304, '赤道 mg 最小；两极 F向=0，mg = F万', C_INK, 12, 'start', True),

        _panel(354, 66, 300, 254, '黄金代换与高度 h 处的重力加速度'),
        '<rect x="370" y="106" width="268" height="58" rx="6" fill="#fff7ed" stroke="#fdba74"/>',
        _text(382, 130, '忽略自转（近地表面 r = R）：', C_ORANGE, 12.5, 'start', True),
        _text(382, 152, 'GMm/R² = mg  ⟹  GM = gR² (黄金代换)', C_INK, 12, 'start', True),
        # g(h)-h 衰减曲线
        _axes(394, 286, 224, 102, 'r = R+h', 'g(h)'),
        _line(450, 196, 450, 286, C_MUTED, 1.2, '4,3'),
        _text(450, 302, 'R', C_INK, 12, 'middle', True),
        _text(520, 302, '2R', C_INK, 12, 'middle', True),
        '<path d="M 450 196 Q 505 245, 608 274" fill="none" stroke="#1268b3" stroke-width="2.6"/>',
        '<circle cx="450" cy="196" r="4" fill="#1268b3"/>',
        '<circle cx="520" cy="252" r="4" fill="#b04437"/>',
        _text(460, 196, 'g₀', C_BLUE, 12, 'start', True),
        _text(530, 246, 'r=2R 时 g=g₀/4', C_RED, 12, 'start', True),
    ])
    return _frame('PHY-MECH-0025', '万有引力分解、黄金代换与高度衰减', '天体引力',
                  body, '地面重力是万有引力的一个分力；忽略自转时 GM = gR²，离地高度 h 处 g′ = g[R/(R+h)]²。')


def _mech_0028():
    # 赤道随转物体、近地卫星与同步卫星轨道对比图
    body = '\n    '.join([
        _panel(26, 66, 344, 254, '“三兄弟”轨道与动力学模型对比'),
        # 地球 (198, 196, R=38)
        '<circle cx="198" cy="196" r="36" fill="#dbeafe" stroke="#1268b3" stroke-width="2.2"/>',
        _text(198, 200, '地球', C_BLUE, 12.5, 'middle', True),
        # ① 赤道随转物体
        '<circle cx="234" cy="196" r="4.5" fill="#bd5d15"/>',
        _text(238, 214, '① 赤道物体', C_ORANGE, 12, 'start', True),
        # ② 近地卫星 r≈R
        '<circle cx="198" cy="196" r="48" fill="none" stroke="#087f80" stroke-width="1.8" stroke-dasharray="5,3"/>',
        '<circle cx="198" cy="148" r="4.5" fill="#087f80"/>',
        _text(210, 144, '② 近地卫星 (T≈85min)', C_TEAL, 12, 'start', True),
        # ③ 同步卫星 r≈6.6R
        '<circle cx="198" cy="196" r="102" fill="none" stroke="#b04437" stroke-width="2"/>',
        '<circle cx="300" cy="196" r="5" fill="#b04437"/>',
        _text(302, 180, '③ 同步卫星', C_RED, 12, 'start', True),
        _text(302, 196, '(T=24h)', C_RED, 12, 'start'),
        # 赤道同角速度连线
        _line(198, 196, 300, 196, C_ORANGE, 1.3, '3,3'),
        _text(40, 308, '①与③同 ω（T=24h），切忌把①套用 v=√(GM/r)！', C_RED, 12, 'start', True),

        _panel(382, 66, 272, 254, '两两比较判据（“搭桥法”）'),
        _text(396, 114, '1. ② 近地 vs ③ 同步（均为卫星）：', C_TEAL, 12.5, 'start', True),
        _text(396, 136, '都只受万有引力 → 按 v=√(GM/r)', C_INK, 12, 'start'),
        _text(396, 158, '得 v₂ > v₃，a₂ > a₃，ω₂ > ω₃', C_TEAL, 12, 'start', True),
        _line(396, 174, 636, 174, C_BORDER, 1),
        _text(396, 198, '2. ① 赤道物体 vs ③ 同步（同周期）：', C_ORANGE, 12.5, 'start', True),
        _text(396, 220, 'T₁ = T₃ = 24h → ω₁ = ω₃', C_INK, 12, 'start'),
        _text(396, 242, '由 v=ωr, a=ω²r：v₃ > v₁，a₃ > a₁', C_ORANGE, 12, 'start', True),
        _line(396, 258, 636, 258, C_BORDER, 1),
        _text(396, 284, '汇总排序：v₂ > v₃ > v₁；a₂ > a₃ > a₁', C_RED, 12.5, 'start', True),
    ])
    return _frame('PHY-MECH-0028', '赤道物体、近地卫星与同步卫星对比', '同步卫星比较',
                  body, '地面物体受支持力非纯粹绕行，应以同步卫星为桥梁：卫星间比高轨低速，①③之间比同 ω。')


def _mech_0031():
    # 恒力功投影与 F_x-x 图像面积求变力功
    body = '\n    '.join([
        _panel(26, 66, 306, 254, '① 恒力做功：分解到位移方向的投影'),
        _hatch_wall_h(44, 314, 238, down=True),
        '<rect x="66" y="204" width="46" height="34" rx="4" fill="#dbeafe" stroke="#1268b3" stroke-width="2"/>',
        _text(89, 225, 'm', C_BLUE, 12.5, 'middle', True),
        _arrow(112, 212, 198, 152, 'red', width=2.8),
        _text(196, 144, 'F', C_RED, 13, 'start', True),
        _arrow(112, 224, 260, 224, 'blue', width=2.6),
        _text(264, 228, 's', C_BLUE, 13, 'start', True),
        _line(198, 152, 198, 224, C_MUTED, 1.4, '4,3'),
        _text(146, 208, 'α', C_INK, 12.5, 'start', True),
        _text(154, 246, 'F cosα', C_RED, 12, 'middle', True),
        _text(44, 278, 'W = F s cosα（只看 F 与位移 s 的夹角）', C_INK, 12.5, 'start', True),
        _text(44, 300, 'α<90° 正功；α=90° 不做功；α>90° 负功', C_MUTED, 12),

        _panel(344, 66, 310, 254, '② 变力做功：Fx-x 图像有向面积'),
        _axes(384, 250, 238, 126, 'x', 'Fx'),
        # 梯形/曲线有向面积
        '<polygon points="384,158 518,158 564,250 384,250" fill="#dbeafe" fill-opacity="0.7"/>',
        '<polygon points="564,250 612,250 612,292 564,292" fill="#fee2e2" fill-opacity="0.8"/>',
        _polyline([(384, 158), (518, 158), (564, 250)], C_BLUE, 2.8),
        _polyline([(564, 250), (564, 292), (612, 292)], C_RED, 2.4),
        _text(456, 210, '正功 +W₁', C_BLUE, 13, 'middle', True),
        _text(588, 276, '−W₂', C_RED, 12, 'middle', True),
        _text(370, 310, '微元累加 W = ∑FₓΔx = 轴上面积 − 轴下面积', C_INK, 12, 'start', True),
    ])
    return _frame('PHY-MECH-0031', '恒力功投影与 Fx-x 图像面积求变力功', '功的计算',
                  body, '恒力功 W = Fs cosα；沿位移轴的变力做功等于 Fx-x 图像与坐标轴围成的有向面积。')


def _mech_0033():
    # 机车恒功率启动 vs 恒加速度启动 v-t 曲线与切换点
    body = '\n    '.join([
        _panel(26, 66, 306, 254, '方式一：恒定功率 P额 启动'),
        _axes(62, 282, 240, 165, 't', 'v'),
        # 凹曲线渐近 vmax
        _line(62, 144, 290, 144, C_MUTED, 1.3, '5,4'),
        _text(56, 148, 'v_m', C_BLUE, 12, 'end', True),
        '<path d="M 62 282 Q 112 162, 286 146" fill="none" stroke="#1268b3" stroke-width="2.8"/>',
        _text(132, 186, 'F = P额/v ↓', C_BLUE, 12, 'start', True),
        _text(132, 206, 'a = (F−f)/m ↓', C_MUTED, 12, 'start'),
        _text(196, 134, 'F=f 时达 v_m = P额/f', C_RED, 12, 'middle', True),
        _text(185, 308, '变加速 → 匀速；P 始终为 P额', C_INK, 12, 'middle', True),

        _panel(344, 66, 310, 254, '方式二：先恒定加速度 a 启动（三段）'),
        _axes(384, 282, 244, 165, 't', 'v'),
        _line(384, 140, 616, 140, C_MUTED, 1.3, '5,4'),
        _text(378, 144, 'v_m', C_TEAL, 12, 'end', True),
        # 匀加速直线到 (474, 192)，再变加速渐近到 140
        _line(384, 282, 474, 192, C_ORANGE, 2.8),
        '<path d="M 474 192 Q 524 146, 612 142" fill="none" stroke="#087f80" stroke-width="2.8"/>',
        '<circle cx="474" cy="192" r="4.5" fill="#b04437"/>',
        _line(474, 192, 474, 282, C_RED, 1.3, '4,3'),
        _line(384, 192, 474, 192, C_RED, 1.3, '4,3'),
        _text(474, 298, 't₁', C_RED, 12, 'middle', True),
        _text(378, 196, 'v₁', C_RED, 12, 'end', True),
        _text(490, 184, '切换点: P 刚达 P额', C_RED, 12, 'start', True),
        _text(412, 244, 'F=ma+f', C_ORANGE, 12, 'end', True),
        _text(538, 130, 'v₁ = P额/(ma+f)', C_TEAL, 12, 'middle', True),
    ])
    return _frame('PHY-MECH-0033', '机车恒功率启动 vs 恒加速度启动', '机车启动模型',
                  body, '恒加速启动的切换点是实际功率刚好达到 P额 的时刻 t₁（此时未达最大速度 v_m = P额/f）。')


def _mech_0034():
    # Ek-x 图像斜率等于合外力 F_合 与往返分段
    body = '\n    '.join([
        _panel(26, 66, 386, 254, 'Ek-x 图像：斜率 k = ΔEk/Δx = F合'),
        _axes(70, 284, 316, 175, 'x / m', 'Ek / J'),
        # 上坡/上滑减速直线（斜率为负 -(mg sinθ + f)）到 x0 处 Ek=0
        _line(70, 122, 340, 284, C_RED, 2.8),
        # 往返下滑直线（斜率大小变小 mg sinθ - f，从 x0 回到 0）
        _line(340, 284, 70, 196, C_BLUE, 2.8),
        '<circle cx="340" cy="284" r="4.5" fill="#173047"/>',
        _text(340, 302, 'x₀(最高点)', C_INK, 12, 'middle', True),
        _text(64, 126, 'Ek₀', C_RED, 12, 'end', True),
        _text(64, 200, 'Ek末', C_BLUE, 12, 'end', True),
        _text(218, 168, '去程斜率 |k₁| = mg sinθ + f', C_RED, 12, 'start', True),
        _text(170, 258, '回程斜率 |k₂| = mg sinθ − f', C_BLUE, 12, 'start', True),
        _arrow(245, 194, 280, 215, 'red', width=1.8),
        _arrow(220, 245, 185, 234, 'blue', width=1.8),

        _panel(424, 66, 230, 254, '斜率联立求解两未知量'),
        _text(438, 114, '由动能定理 dEk = F合 dx：', C_INK, 12.5, 'start', True),
        _text(438, 140, '图像任意段斜率 ≡ 该段合外力', C_BLUE, 12, 'start', True),
        _line(438, 158, 636, 158, C_BORDER, 1),
        _text(438, 184, '往返两直线的黄金联立：', C_INK, 12.5, 'start', True),
        _text(438, 210, '• 去程 |k₁| = F下 + f', C_RED, 12, 'start'),
        _text(438, 234, '• 回程 |k₂| = F下 − f', C_BLUE, 12, 'start'),
        _text(438, 266, '两式相减除以 2 → 立刻得 f', C_TEAL, 12.5, 'start', True),
        _text(438, 294, '损失机械能 ΔE = Ek₀ − Ek末', C_ORANGE, 12, 'start', True),
    ])
    return _frame('PHY-MECH-0034', 'Ek-x 图像斜率与斜面往返分段', '动能定理图像',
                  body, '由 ΔEk = F合 Δx 可知 Ek-x 图像斜率即合外力 F合；去程与回程两直线斜率差直接给出摩擦力。')


def _mech_0035():
    # 重力做功与曲面/折线路径无关示意
    body = '\n    '.join([
        _panel(26, 66, 404, 254, '重力做功只取决于初末高度差 h = h₁ − h₂'),
        # 两水平等势面（高度线）
        _line(48, 116, 406, 116, C_BLUE, 1.6, '5,4'),
        _text(52, 108, '初高度 h₁', C_BLUE, 12, 'start', True),
        _line(48, 266, 406, 266, C_TEAL, 1.6, '5,4'),
        _text(52, 284, '末高度 h₂（零势能参考面）', C_TEAL, 12, 'start', True),
        # 高度差标尺
        _arrow(76, 116, 76, 266, 'ink', width=1.8, double=True),
        _text(84, 196, 'h', C_INK, 13, 'start', True),
        # 路径 1：竖直下落
        _arrow(140, 116, 140, 262, 'red', width=2.6),
        _text(140, 298, '① 竖直', C_RED, 12, 'middle', True),
        # 路径 2：斜直面
        _arrow(140, 116, 268, 262, 'orange', width=2.6),
        _text(268, 298, '② 斜面', C_ORANGE, 12, 'middle', True),
        # 路径 3：任意光滑曲面
        '<path d="M 140 116 C 260 116, 240 218, 372 262" fill="none" stroke="#087f80" stroke-width="2.8"/>',
        _arrow(356, 254, 372, 262, 'teal', width=2.6),
        _text(372, 298, '③ 曲面', C_TEAL, 12, 'middle', True),
        '<circle cx="140" cy="116" r="5" fill="#173047"/>',
        _text(140, 106, 'A', C_INK, 12.5, 'middle', True),
        _text(226, 144, '均满足 W_G = mgh', C_INK, 13, 'start', True),

        _panel(442, 66, 212, 254, '保守力与重力势能'),
        _text(456, 114, '1. 路径无关性：', C_INK, 12.5, 'start', True),
        _text(456, 136, '沿 ① ② ③ 下到同一高度', C_MUTED, 12),
        _text(456, 158, 'W_G1 = W_G2 = W_G3 = mgh', C_BLUE, 12, 'start', True),
        _line(456, 174, 636, 174, C_BORDER, 1),
        _text(456, 198, '2. 与重力势能关系：', C_INK, 12.5, 'start', True),
        _text(456, 222, 'W_G = Ep₁ − Ep₂ = −ΔEp', C_RED, 12.5, 'start', True),
        _text(456, 248, '3. 零势能面约定：', C_INK, 12.5, 'start', True),
        _text(456, 270, 'Ep 值相对，但 ΔEp 绝对不变', C_TEAL, 12, 'start', True),
    ])
    return _frame('PHY-MECH-0035', '重力做功的路径无关性与保守力', '重力势能',
                  body, '重力属于保守力，做功只取决于初末高度差 W_G = mgh = −ΔEp，与具体曲面或折线路径无关。')


def _mech_0036():
    # F-x 三角面积推导弹性势能 ½kx² 与竖直落球三临界点
    body = '\n    '.join([
        _panel(26, 66, 280, 254, 'F-x 面积推导弹性势能 Ep = ½kx²'),
        _axes(66, 270, 214, 160, 'x', 'F'),
        '<polygon points="66,270 236,136 236,270" fill="#dbeafe" fill-opacity="0.72"/>',
        _line(66, 270, 248, 126, C_BLUE, 2.8),
        _line(236, 136, 236, 270, C_BLUE, 1.3, '4,3'),
        _text(236, 286, 'x', C_BLUE, 12.5, 'middle', True),
        _text(58, 140, 'kx', C_BLUE, 12, 'end', True),
        _line(66, 136, 236, 136, C_MUTED, 1.2, '4,3'),
        _text(176, 234, 'W = ½·x·kx', C_BLUE, 12.5, 'middle', True),
        _text(176, 254, '= ½kx²', C_RED, 13, 'middle', True),
        _text(42, 308, '斜率 k，三角面积即弹簧做功/势能', C_MUTED, 12),

        _panel(318, 66, 336, 254, '竖直落球压弹簧：三临界状态'),
        # 1. 刚接触 x=0
        _text(372, 108, '① 刚接触', C_MUTED, 12, 'middle', True),
        _spring_v(372, 152, 268, coils=6, amp=6, color=C_MUTED),
        '<circle cx="372" cy="140" r="10" fill="#e2e8f0" stroke="#334155" stroke-width="1.8"/>',
        _text(372, 288, 'a=g↓ (继续加速)', C_MUTED, 12, 'middle'),
        # 2. 平衡点 kx=mg
        _text(486, 108, '② 平衡点', C_TEAL, 12, 'middle', True),
        _spring_v(486, 184, 268, coils=6, amp=6, color=C_TEAL),
        '<circle cx="486" cy="172" r="10" fill="#d1fae5" stroke="#087f80" stroke-width="2"/>',
        _text(486, 288, 'kx=mg, a=0', C_TEAL, 12, 'middle', True),
        _text(486, 306, 'v 达最大值!', C_TEAL, 12, 'middle', True),
        # 3. 最低点 v=0
        _text(598, 108, '③ 最低点', C_RED, 12, 'middle', True),
        _spring_v(598, 212, 268, coils=6, amp=6, color=C_RED),
        '<circle cx="598" cy="200" r="10" fill="#fee2e2" stroke="#b04437" stroke-width="2"/>',
        _text(598, 288, 'v=0, kx>mg', C_RED, 12, 'middle', True),
        _text(598, 306, 'a 向上最大', C_RED, 12, 'middle', True),
        _hatch_wall_h(334, 636, 268, down=True),
    ])
    return _frame('PHY-MECH-0036', '弹性势能 ½kx² 与落球压弹簧三态', '弹性势能',
                  body, 'F-x 三角面积给出 Ep = ½kx²；落球压弹簧过程在平衡点 kx=mg 处速率最大，不是刚接触点。')


def _mech_0039():
    # 功与能量转账四组功能关系对照图
    rows = [
        ('合外力总功 W合', '动能变化 ΔEk', 'W合 = ΔEk（动能定理）', C_BLUE, C_BLUE_BG),
        ('重力做功 W_G', '重力势能 ΔEp重', 'W_G = −ΔEp重', C_TEAL, C_TEAL_BG),
        ('弹簧弹力功 W弹', '弹性势能 ΔEp弹', 'W弹 = −ΔEp弹', C_ORANGE, C_ORANGE_BG),
        ('除重力弹力外其他力功', '机械能变化 ΔE机', 'W其它 = ΔE机（如生热 Q）', C_RED, C_RED_BG),
    ]
    items = []
    for i, (left_lbl, right_lbl, eq_lbl, col, bg) in enumerate(rows):
        ry = 98 + i * 54
        items.append(f'<rect x="38" y="{ry}" width="176" height="40" rx="7" fill="{bg}" stroke="{col}" stroke-width="1.6"/>')
        items.append(_text(126, ry + 24.5, left_lbl, col, 12.5, 'middle', True))
        items.append(_arrow(218, ry + 20, 270, ry + 20, 'slate', width=2.2))
        items.append(f'<rect x="274" y="{ry}" width="166" height="40" rx="7" fill="#ffffff" stroke="{col}" stroke-width="1.6"/>')
        items.append(_text(357, ry + 24.5, right_lbl, C_INK, 12.5, 'middle', True))
        items.append(f'<rect x="454" y="{ry}" width="194" height="40" rx="7" fill="#f8fafc" stroke="{C_BORDER}"/>')
        items.append(_text(551, ry + 24.5, eq_lbl, col, 12, 'middle', True))

    body = '\n    '.join([
        _text(126, 82, '做功（能量转账指令）', C_INK, 13, 'middle', True),
        _text(357, 82, '对应账户余额变化', C_INK, 13, 'middle', True),
        _text(551, 82, '定量转换账单', C_INK, 13, 'middle', True),
        *items,
    ])
    return _frame('PHY-MECH-0039', '四组核心功能关系能量转账对照', '功能关系',
                  body, '做功是能量转化量度：合外力功改动能，重力/弹力功改势能，其它力功改机械能。')


def _mech_0040():
    # 一维代数作差与二维动量变化 Δp=p₂-p₁ 矢量三角形
    body = '\n    '.join([
        _panel(26, 66, 306, 254, '① 一维碰撞/反弹：先定正方向再代符号'),
        _arrow(48, 128, 306, 128, 'slate', width=1.8),
        _text(308, 132, '+x', C_SLATE, 12.5, 'start', True),
        # 撞墙前 +v1
        '<circle cx="100" cy="170" r="12" fill="#dbeafe" stroke="#1268b3" stroke-width="2"/>',
        _arrow(114, 170, 198, 170, 'blue', width=2.6),
        _text(156, 158, 'p₁ = +mv₁', C_BLUE, 12, 'middle', True),
        _hatch_wall_v(268, 146, 240, left=False),
        # 反弹后 -v2
        '<circle cx="248" cy="216" r="12" fill="#fee2e2" stroke="#b04437" stroke-width="2"/>',
        _arrow(234, 216, 134, 216, 'red', width=2.6),
        _text(182, 206, 'p₂ = −mv₂', C_RED, 12, 'middle', True),
        _text(44, 268, 'Δp = p₂ − p₁ = −mv₂ − (+mv₁)', C_INK, 12.5, 'start', True),
        _text(44, 292, '大小 |Δp| = m(v₁ + v₂)，负号表方向向左', C_RED, 12, 'start', True),

        _panel(344, 66, 310, 254, '② 二维折转：矢量三角形 Δp = p₂ − p₁'),
        # 墙/斜撞，或共起点 O(400, 224)
        '<circle cx="400" cy="224" r="4" fill="#173047"/>',
        _text(388, 230, 'O', C_INK, 12.5, 'end', True),
        _arrow(400, 224, 540, 224, 'blue', width=2.8),
        _text(476, 244, 'p₁ (初动量)', C_BLUE, 12.5, 'middle', True),
        _arrow(400, 224, 470, 118, 'teal', width=2.8),
        _text(422, 162, 'p₂ (末动量)', C_TEAL, 12.5, 'end', True),
        _arrow(540, 224, 473, 122, 'red', width=3.0),
        _text(520, 168, 'Δp = p₂ − p₁', C_RED, 12.5, 'start', True),
        _text(360, 276, '几何法：p₁ 末端指向 p₂ 末端', C_INK, 12, 'start', True),
        _text(360, 298, '若 |p₁|=|p₂| 且夹角 90° → |Δp|=√2 mv', C_PURPLE, 12, 'start', True),
    ])
    return _frame('PHY-MECH-0040', '动量变化量 Δp = p₂ − p₁ 的一维与二维求法', '动量矢量性',
                  body, '动量是矢量，一维问题必须规定正方向并代入正负号；二维问题用共起点矢量三角形求 Δp。')


def _mech_0041():
    # F-t 图像面积求变力冲量与缓冲减峰机制
    body = '\n    '.join([
        _panel(26, 66, 404, 254, 'F-t 图像：面积相同（I = Δp），缓冲拉长 Δt 降低峰值'),
        _axes(64, 280, 344, 175, 't', 'F'),
        # 尖峰无缓冲（红）：t from 100 to 164, peak y=118
        '<path d="M 100 280 Q 132 100, 164 280 Z" fill="#fee2e2" fill-opacity="0.7" stroke="#b04437" stroke-width="2.6"/>',
        # 缓冲平峰（蓝）：t from 100 to 330, peak y=214
        '<path d="M 100 280 Q 215 162, 330 280 Z" fill="#dbeafe" fill-opacity="0.6" stroke="#1268b3" stroke-width="2.6"/>',
        _line(100, 118, 220, 118, C_RED, 1.2, '4,3'),
        _text(224, 122, 'Fmax 硬碰峰值高', C_RED, 12, 'start', True),
        _line(215, 220, 340, 220, C_BLUE, 1.2, '4,3'),
        _text(278, 206, 'Fmax 缓冲峰值低', C_BLUE, 12, 'start', True),
        _text(132, 300, 'Δt₁ 短', C_RED, 12, 'middle', True),
        _text(255, 300, 'Δt₂ 长（垫海绵/屈膝）', C_BLUE, 12, 'middle', True),

        _panel(442, 66, 212, 254, '动量定理 I = F平均 Δt'),
        _text(454, 114, '1. 变力冲量：', C_INK, 12.5, 'start', True),
        _text(454, 138, 'I = F-t 图像与 t 轴围成面积', C_BLUE, 12, 'start', True),
        _line(454, 154, 636, 154, C_BORDER, 1),
        _text(454, 178, '2. 缓冲机制逻辑链：', C_INK, 12.5, 'start', True),
        _text(454, 202, '动量变化 Δp 固定 → 面积相等', C_INK, 12, 'start'),
        _text(454, 224, '延长作用时间 Δt', C_TEAL, 12, 'start', True),
        _text(454, 246, '⟹ 平均作用力 F平均 = Δp/Δt ↓', C_BLUE, 12, 'start', True),
        _text(454, 274, '易错：脚落地不仅有地面', C_RED, 12, 'start', True),
        _text(454, 294, '支持力 N，还有重力冲量 mgΔt', C_RED, 12, 'start'),
    ])
    return _frame('PHY-MECH-0041', 'F-t 图像面积求冲量与缓冲减峰机制', '动量定理',
                  body, 'F-t 面积等于合外力冲量 I = Δp；在 Δp 一定时，缓冲拉长 Δt 可显著减小平均撞击力。')


def _mech_0045():
    # 静止二分爆炸/反冲动量等大反向与动能反比分配
    body = '\n    '.join([
        _panel(26, 66, 376, 254, '初态静止系统二分反冲（内力远大于外力）'),
        # 初态
        _text(52, 114, '初态静止（v₀ = 0，p总 = 0）：', C_INK, 12.5, 'start', True),
        '<rect x="150" y="128" width="96" height="34" rx="5" fill="#e2e8f0" stroke="#334155" stroke-width="2"/>',
        _text(198, 149, 'm₁ + m₂', C_INK, 12.5, 'middle', True),
        _line(48, 182, 374, 182, C_BORDER, 1),
        # 炸开后
        _text(52, 208, '爆炸/弹开瞬间（动量等大反向）：', C_RED, 12.5, 'start', True),
        '<rect x="114" y="230" width="50" height="36" rx="5" fill="#dbeafe" stroke="#1268b3" stroke-width="2"/>',
        _text(139, 253, 'm₁', C_BLUE, 13, 'middle', True),
        _arrow(112, 248, 46, 248, 'blue', width=2.8),
        _text(74, 236, 'v₁', C_BLUE, 12.5, 'middle', True),
        '<rect x="230" y="222" width="76" height="44" rx="5" fill="#fee2e2" stroke="#b04437" stroke-width="2"/>',
        _text(268, 249, 'm₂', C_RED, 13, 'middle', True),
        _arrow(308, 244, 356, 244, 'red', width=2.8),
        _text(336, 232, 'v₂', C_RED, 12.5, 'middle', True),
        _text(198, 296, 'm₁v₁ = m₂v₂，位移 x₁/x₂ = m₂/m₁', C_TEAL, 12.5, 'middle', True),

        _panel(414, 66, 240, 254, '动能按质量反比分配！'),
        _text(428, 114, 'p₁ = p₂ = p，且 Ek = p²/(2m)', C_INK, 12.5, 'start', True),
        '<rect x="428" y="136" width="212" height="58" rx="7" fill="#eff6ff" stroke="#1268b3"/>',
        _text(534, 160, 'Ek₁ / Ek₂ = m₂ / m₁', C_BLUE, 14.5, 'middle', True),
        _text(534, 182, '轻者拿走绝大多数动能！', C_RED, 12, 'middle', True),
        _text(428, 224, '总释放内能/弹性势能：', C_INK, 12.5, 'start', True),
        _text(428, 248, 'ΔE = Ek₁ + Ek₂', C_TEAL, 12.5, 'start', True),
        _text(428, 274, 'Ek₁ = [m₂/(m₁+m₂)] · ΔE', C_BLUE, 12, 'start', True),
        _text(428, 296, 'Ek₂ = [m₁/(m₁+m₂)] · ΔE', C_RED, 12, 'start', True),
    ])
    return _frame('PHY-MECH-0045', '静止二分爆炸反冲与动能反比分配', '爆炸与反冲',
                  body, '静止二分系统动量等大反向 m₁v₁ = m₂v₂，速度、位移与动能均与质量成反比（轻者动能大）。')


def _mech_0046():
    # 弹簧连接双物块从初态到共速最大压缩量过程图
    body = '\n    '.join([
        _panel(26, 66, 396, 254, '弹簧双振子：三关键时刻状态演进'),
        # 1. 初态
        _text(42, 122, '① 初态（原长）：', C_BLUE, 12, 'start', True),
        '<rect x="150" y="106" width="38" height="24" rx="4" fill="#dbeafe" stroke="#1268b3" stroke-width="1.8"/>',
        _text(169, 122, 'm₁', C_BLUE, 12, 'middle', True),
        _arrow(190, 118, 226, 118, 'blue', width=2.2),
        _text(208, 108, 'v₀', C_BLUE, 12, 'middle', True),
        _spring_h(232, 326, 118, coils=6, amp=5, color=C_MUTED),
        '<rect x="326" y="106" width="44" height="24" rx="4" fill="#fee2e2" stroke="#b04437" stroke-width="1.8"/>',
        _text(348, 122, 'm₂', C_RED, 12, 'middle', True),
        # 2. 共速最压
        _text(42, 184, '② 共速（最短）：', C_TEAL, 12, 'start', True),
        '<rect x="190" y="166" width="38" height="24" rx="4" fill="#d1fae5" stroke="#087f80" stroke-width="2"/>',
        _text(209, 182, 'm₁', C_TEAL, 12, 'middle', True),
        _spring_h(228, 286, 178, coils=6, amp=6, color=C_TEAL),
        '<rect x="286" y="166" width="44" height="24" rx="4" fill="#d1fae5" stroke="#087f80" stroke-width="2"/>',
        _text(308, 182, 'm₂', C_TEAL, 12, 'middle', True),
        _arrow(334, 178, 376, 178, 'teal', width=2.4),
        _text(380, 182, 'v共', C_TEAL, 12, 'start', True),
        _text(257, 206, 'x_max（弹性势能最大）', C_TEAL, 12, 'middle', True),
        # 3. 恢复原长
        _text(42, 260, '③ 再回原长：', C_PURPLE, 12, 'start', True),
        '<rect x="164" y="242" width="38" height="24" rx="4" fill="#f5f3ff" stroke="#6d28d9" stroke-width="1.8"/>',
        _text(183, 258, 'm₁', C_PURPLE, 12, 'middle', True),
        _spring_h(202, 296, 254, coils=6, amp=5, color=C_PURPLE),
        '<rect x="296" y="242" width="44" height="24" rx="4" fill="#f5f3ff" stroke="#6d28d9" stroke-width="1.8"/>',
        _text(318, 258, 'm₂', C_PURPLE, 12, 'middle', True),
        _arrow(342, 254, 392, 254, 'purple', width=2.2),
        _text(368, 244, 'v₂最大', C_PURPLE, 12, 'middle', True),
        _text(220, 298, '等效于完全弹性碰撞！', C_PURPLE, 12, 'middle', True),

        _panel(434, 66, 220, 254, '双守恒求解公式'),
        _text(448, 114, '1. 动量守恒求共速：', C_INK, 12.5, 'start', True),
        _text(448, 138, 'm₁v₀ = (m₁ + m₂) v共', C_BLUE, 12.5, 'start', True),
        _line(448, 156, 636, 156, C_BORDER, 1),
        _text(448, 180, '2. 机械能守恒求 x_max：', C_INK, 12.5, 'start', True),
        _text(448, 204, '½m₁v₀² = ½(m₁+m₂)v共² + Ep', C_TEAL, 12, 'start', True),
        _text(448, 232, 'Ep_max = ½kx_max²', C_RED, 12.5, 'start', True),
        _text(448, 254, '= ½ · [m₁m₂/(m₁+m₂)] · v₀²', C_RED, 12, 'start', True),
        _text(448, 288, '分离或再原长时：Ep = 0', C_PURPLE, 12, 'start', True),
    ])
    return _frame('PHY-MECH-0046', '弹簧连接双物体与最大压缩量模型', '动量与机械能双守恒',
                  body, '共速时刻两物块相对静止，弹簧形变量最大且弹性势能等于系统总动能的折合损失 ½μv₀²。')


# ===========================================================================
# 二、电磁学 EM（32 课）
# ===========================================================================

def _em_0001():
    # 感应起电操作顺序三步示意图
    body = '\n    '.join([
        _panel(26, 66, 200, 212, '① 靠近（静电感应）', C_BLUE),
        _charge(66, 174, '+', '带正电球 C', r=13),
        '<rect x="108" y="156" width="96" height="36" rx="18" fill="#e2e8f0" stroke="#334155" stroke-width="2"/>',
        _line(156, 156, 156, 192, C_MUTED, 1.2, '3,2'),
        _text(130, 178, '−−−', C_BLUE, 13, 'middle', True),
        _text(182, 178, '+++', C_RED, 13, 'middle', True),
        _text(130, 210, 'A 端(近)', C_BLUE, 12, 'middle', True),
        _text(182, 210, 'B 端(远)', C_RED, 12, 'middle', True),
        _text(126, 250, '自由电子左移聚集', C_MUTED, 12, 'middle'),

        _panel(240, 66, 200, 212, '② 先分开 A、B 导体', C_TEAL),
        _charge(274, 174, '+', 'C 仍在!', r=12),
        '<rect x="304" y="156" width="52" height="36" rx="10" fill="#dbeafe" stroke="#1268b3" stroke-width="2"/>',
        _text(330, 179, 'A (−)', C_BLUE, 12.5, 'middle', True),
        '<rect x="372" y="156" width="52" height="36" rx="10" fill="#fee2e2" stroke="#b04437" stroke-width="2"/>',
        _text(398, 179, 'B (+)', C_RED, 12.5, 'middle', True),
        _arrow(356, 174, 372, 174, 'teal', width=1.8, double=True),
        _text(340, 232, '趁 C 未移走前先分离', C_TEAL, 12, 'middle', True),
        _text(340, 254, '（若接地则先撤地线）', C_MUTED, 12, 'middle'),

        _panel(454, 66, 200, 212, '③ 再移走施感球 C', C_ORANGE),
        '<rect x="478" y="156" width="60" height="36" rx="10" fill="#dbeafe" stroke="#1268b3" stroke-width="2"/>',
        _text(508, 179, 'A 带负电', C_BLUE, 12, 'middle', True),
        '<rect x="564" y="156" width="60" height="36" rx="10" fill="#fee2e2" stroke="#b04437" stroke-width="2"/>',
        _text(594, 179, 'B 带正电', C_RED, 12, 'middle', True),
        _text(554, 232, '电荷均匀分布在外表面', C_INK, 12, 'middle', True),
        _text(554, 254, 'A、B 净带等量异种电荷', C_ORANGE, 12, 'middle', True),

        '<rect x="26" y="286" width="628" height="34" rx="6" fill="#fef2f2" stroke="#fecaca"/>',
        _text(340, 307.5, '禁忌顺序：若先移走 C 再分开 A、B，自由电子瞬间回流中和，两导体均不带电！', C_RED, 12.5, 'middle', True),
    ])
    return _frame('PHY-EM-0001', '感应起电操作顺序三步示意图', '电荷守恒与起电',
                  body, '感应起电或接地起电时，必须“先隔离（分开导体或断开地线），再移走施感带电体”。')


def _em_0002():
    # 近距离带电金属球电荷重分布偏离球心距示意
    body = '\n    '.join([
        _panel(26, 66, 306, 254, '① 近距离同种电荷：排斥向外偏'),
        '<circle cx="122" cy="180" r="38" fill="#fee2e2" stroke="#b04437" stroke-width="2"/>',
        '<circle cx="242" cy="180" r="38" fill="#fee2e2" stroke="#b04437" stroke-width="2"/>',
        # 球心标点
        '<circle cx="122" cy="180" r="3.5" fill="#173047"/><circle cx="242" cy="180" r="3.5" fill="#173047"/>',
        # 电荷偏向外侧
        _text(98, 184, '++', C_RED, 14, 'middle', True),
        _text(266, 184, '++', C_RED, 14, 'middle', True),
        _arrow(122, 230, 242, 230, 'slate', width=1.6, double=True),
        _text(182, 224, '球心距 r', C_SLATE, 12, 'middle'),
        _arrow(98, 252, 266, 252, 'red', width=2.2, double=True),
        _text(182, 270, "等效距离 r' > r", C_RED, 12.5, 'middle', True),
        _text(182, 300, '库仑力 F < k|q₁q₂|/r²', C_RED, 13, 'middle', True),

        _panel(344, 66, 310, 254, '② 近距离异种电荷：吸引向内聚'),
        '<circle cx="438" cy="180" r="38" fill="#fee2e2" stroke="#b04437" stroke-width="2"/>',
        '<circle cx="558" cy="180" r="38" fill="#dbeafe" stroke="#1268b3" stroke-width="2"/>',
        '<circle cx="438" cy="180" r="3.5" fill="#173047"/><circle cx="558" cy="180" r="3.5" fill="#173047"/>',
        # 电荷偏向内侧
        _text(462, 184, '++', C_RED, 14, 'middle', True),
        _text(534, 184, '−−', C_BLUE, 14, 'middle', True),
        _arrow(438, 230, 558, 230, 'slate', width=1.6, double=True),
        _text(498, 224, '球心距 r', C_SLATE, 12, 'middle'),
        _arrow(462, 252, 534, 252, 'teal', width=2.2, double=True),
        _text(498, 270, "等效距离 r'' < r", C_TEAL, 12.5, 'middle', True),
        _text(498, 300, '库仑力 F > k|q₁q₂|/r²', C_TEAL, 13, 'middle', True),
    ])
    return _frame('PHY-EM-0002', '近距离带电金属球的电荷重分布效应', '点电荷近似条件',
                  body, '近距金属球不可视作点电荷：同种互斥等效距变大(F<F₀)，异种相吸等效距变小(F>F₀)。')


def _em_0003():
    # 多点电荷电场强度矢量叠加平行四边形法
    body = '\n    '.join([
        _panel(26, 66, 392, 254, '场强叠加平行四边形法则（测试点 P）'),
        _charge(92, 266, '+', '+q₁', r=13),
        _charge(344, 266, '−', '−q₂', r=13),
        # P 点在 (218, 178)
        '<circle cx="218" cy="178" r="5" fill="#173047"/>',
        _text(218, 198, 'P', C_INK, 13, 'middle', True),
        _line(92, 266, 218, 178, C_MUTED, 1.3, '4,3'),
        _line(344, 266, 218, 178, C_MUTED, 1.3, '4,3'),
        # E1 背离 +q1: 方向 (126, -88) -> 归一化约 (0.82, -0.57)，长度 92 -> (+75, -52) -> (293, 126)
        _arrow(218, 178, 293, 126, 'red', width=2.6),
        _text(278, 114, 'E₁ (背离 +q₁)', C_RED, 12, 'middle', True),
        # E2 指向 -q2: 方向 (126, +88) -> 长度 84 -> (+69, +48) -> (287, 226)
        _arrow(218, 178, 287, 226, 'blue', width=2.6),
        _text(286, 242, 'E₂ (指向 −q₂)', C_BLUE, 12, 'middle', True),
        # 平行四边形虚线到合力终点 (362, 174)
        _line(293, 126, 362, 174, C_MUTED, 1.5, '4,3'),
        _line(287, 226, 362, 174, C_MUTED, 1.5, '4,3'),
        _arrow(218, 178, 360, 174, 'teal', width=3.2),
        _text(366, 178, 'E合', C_TEAL, 13.5, 'start', True),

        _panel(430, 66, 224, 254, '场强叠加标准四步动作'),
        _text(444, 114, '① 遮住其他，逐个求分场强', C_INK, 12, 'start', True),
        _text(444, 136, 'E_i = k|Q_i| / r_i²（不带正负号）', C_MUTED, 12),
        _text(444, 168, '② 正负只用来判断方向', C_INK, 12, 'start', True),
        _text(444, 190, '正源背离、负源指向目标点 P', C_RED, 12, 'start'),
        _text(444, 222, '③ 平行四边形或正交分解', C_INK, 12, 'start', True),
        _text(444, 244, '对称分布优先利用垂直分量抵消', C_TEAL, 12, 'start'),
        _text(444, 276, '④ 切记：电势是标量直接代数加，', C_BLUE, 12, 'start', True),
        _text(444, 296, '场强是矢量必须矢量和！', C_BLUE, 12, 'start', True),
    ])
    return _frame('PHY-EM-0003', '电场强度的矢量叠加平行四边形法', '场强叠加原理',
                  body, '某点合场强等于各分场强的矢量和：公式算大小不代正负号，电性用来定背离或指向，再矢量合成。')


def _em_0004():
    # 等量异种与等量同种点电荷电场线与对称轴对比图
    body = '\n    '.join([
        _panel(26, 66, 306, 254, '① 等量异种点电荷（+Q 与 −Q）'),
        # 中垂线与连线
        _line(46, 184, 312, 184, C_SLATE, 1.3, '4,3'),
        _line(179, 98, 179, 272, C_TEAL, 1.8, '5,4'),
        _charge(106, 184, '+', '+Q', r=12),
        _charge(252, 184, '−', '−Q', r=12),
        '<circle cx="179" cy="184" r="3.5" fill="#173047"/>',
        _text(186, 176, 'O', C_INK, 12, 'start', True),
        # 电场线从 +Q 弯向 -Q
        _arrow(118, 184, 238, 184, 'red', width=2),
        '<path d="M 114 174 Q 179 124, 244 174" fill="none" stroke="#b04437" stroke-width="1.8"/>',
        '<path d="M 114 194 Q 179 244, 244 194" fill="none" stroke="#b04437" stroke-width="1.8"/>',
        '<path d="M 106 172 Q 179 92, 252 172" fill="none" stroke="#b04437" stroke-width="1.5"/>',
        '<path d="M 106 196 Q 179 276, 252 196" fill="none" stroke="#b04437" stroke-width="1.5"/>',
        _text(179, 114, '中垂线 φ=0 等势面', C_TEAL, 12, 'middle', True),
        _text(42, 290, '连线：O 点场强最小(非零)，同向', C_INK, 12, 'start', True),
        _text(42, 309, '中垂线：O 点场强最大，均向右', C_TEAL, 12, 'start', True),

        _panel(344, 66, 310, 254, '② 等量同种点电荷（+Q 与 +Q）'),
        _line(364, 184, 634, 184, C_SLATE, 1.3, '4,3'),
        _line(499, 98, 499, 272, C_PURPLE, 1.5, '5,4'),
        _charge(426, 184, '+', '+Q', r=12),
        _charge(572, 184, '+', '+Q', r=12),
        '<circle cx="499" cy="184" r="4" fill="#6d28d9"/>',
        _text(499, 172, 'O(E=0)', C_PURPLE, 12, 'middle', True),
        # 排斥向上下弯出电场线
        '<path d="M 436 174 Q 494 156, 492 104" fill="none" stroke="#b04437" stroke-width="1.8"/>',
        '<path d="M 562 174 Q 504 156, 506 104" fill="none" stroke="#b04437" stroke-width="1.8"/>',
        '<path d="M 436 194 Q 494 212, 492 264" fill="none" stroke="#b04437" stroke-width="1.8"/>',
        '<path d="M 562 194 Q 504 212, 506 264" fill="none" stroke="#b04437" stroke-width="1.8"/>',
        _arrow(499, 152, 499, 108, 'purple', width=2),
        _arrow(499, 216, 499, 260, 'purple', width=2),
        _text(360, 290, '连线：O 点 E=0，两侧方向相反', C_INK, 12, 'start', True),
        _text(360, 309, '中垂线：从 O 向外 E 先增大后减小', C_PURPLE, 12, 'start', True),
    ])
    return _frame('PHY-EM-0004', '等量异种与等量同种点电荷电场对比', '对称电场分布',
                  body, '等量异种中垂线是零势面、O 点 E_连最小/E_垂最大；等量同种 O 点 E=0、中垂线外 E 先增后减。')


def _em_0007():
    # 匀强电场 U=Ed 投影距离与等差等势面疏密图
    eq_lines = []
    for i, px in enumerate([95, 165, 235, 305, 375]):
        eq_lines.append(_line(px, 118, px, 272, C_TEAL, 1.8, '5,4'))
        eq_lines.append(_text(px, 110, f'{40 - i * 10}V', C_TEAL, 12, 'middle', True))
    e_arrows = [_arrow(58, py, 405, py, 'blue', width=2.2) for py in [142, 192, 242]]

    body = '\n    '.join([
        _panel(26, 66, 396, 254, '匀强电场：等差等势面等间距，U_AB = E · d'),
        *e_arrows,
        *eq_lines,
        _text(405, 132, 'E', C_BLUE, 13.5, 'start', True),
        # 斜线段 A(165, 154) 到 B(305, 234)
        _line(165, 154, 305, 234, C_RED, 2.8),
        _line(165, 154, 305, 154, C_ORANGE, 2.2, '4,3'),
        _line(305, 154, 305, 234, C_MUTED, 1.5, '3,3'),
        '<circle cx="165" cy="154" r="4.5" fill="#b04437"/><circle cx="305" cy="234" r="4.5" fill="#b04437"/>',
        _text(154, 150, 'A', C_RED, 13, 'end', True),
        _text(314, 244, 'B', C_RED, 13, 'start', True),
        _text(204, 172, 'θ', C_INK, 12, 'start', True),
        _text(235, 146, 'd = L_AB cosθ', C_ORANGE, 12.5, 'middle', True),
        _text(220, 298, '沿电场线电势降落最快（等势面越密 E 越大）', C_INK, 12, 'middle', True),

        _panel(434, 66, 220, 254, '平行等距线段电势差推论'),
        _text(448, 114, '1. d 是沿电场线投影距离：', C_INK, 12.5, 'start', True),
        _text(448, 138, 'U_AB = φ_A − φ_B = E·d > 0', C_BLUE, 12.5, 'start', True),
        _text(448, 160, '（逆着 E 走电势差为负）', C_MUTED, 12),
        _line(448, 178, 636, 178, C_BORDER, 1),
        _text(448, 202, '2. 匀强电场“等距等压”推论：', C_TEAL, 12.5, 'start', True),
        _text(448, 226, '任意平行且等长的线段 AB ∥ CD', C_INK, 12),
        _text(448, 248, '投影相等 ⟹ U_AB = U_CD', C_RED, 12.5, 'start', True),
        _text(448, 276, '3. 线段中点电势：φ_中 = (φ_A+φ_B)/2', C_ORANGE, 12, 'start', True),
    ])
    return _frame('PHY-EM-0007', '匀强电场 U = Ed 投影与等差等势面', '电势差与场强',
                  body, 'U_AB = E·d 的 d 为沿场强投影距离；平行等长线段 U 相等，中点电势为两端均值。')


def _em_0008():
    # φ-x 斜率负值=Ex 与 Ex-x 有向面积=U 双图对照
    body = '\n    '.join([
        _panel(26, 66, 306, 254, '① φ-x 图像：斜率决定 Ex 大小与方向'),
        _axes(66, 260, 240, 152, 'x', 'φ'),
        # 先升后降的折线或平滑曲线
        _polyline([(66, 220), (168, 132), (274, 246)], C_BLUE, 2.8),
        _line(168, 132, 168, 260, C_MUTED, 1.3, '4,3'),
        _text(168, 276, 'x₀', C_INK, 12, 'middle', True),
        _text(114, 154, '斜率 > 0', C_TEAL, 12, 'end', True),
        _text(114, 172, 'Eₓ < 0 (向左)', C_TEAL, 12, 'end', True),
        _text(224, 162, '斜率 < 0', C_RED, 12, 'start', True),
        _text(224, 180, 'Eₓ > 0 (向右)', C_RED, 12, 'start', True),
        _text(42, 304, '公式：Eₓ = −Δφ/Δx（曲线极值点处 Eₓ = 0）', C_BLUE, 12, 'start', True),

        _panel(344, 66, 310, 254, '② Ex-x 图像：有向面积 = 电势差 U'),
        _axes(384, 212, 244, 102, 'x', 'Eₓ'),
        _line(384, 212, 384, 276, C_SLATE, 1.8),
        # 轴上正面积 x1..x0，轴下负面积 x0..x2
        '<polygon points="384,212 384,142 500,142 500,212" fill="#dbeafe" fill-opacity="0.72"/>',
        '<polygon points="500,212 500,262 602,262 602,212" fill="#fee2e2" fill-opacity="0.72"/>',
        _polyline([(384, 142), (500, 142), (500, 262), (602, 262)], C_INK, 2.6),
        _text(442, 182, 'S₁ > 0 (φ↓)', C_BLUE, 12, 'middle', True),
        _text(552, 244, 'S₂ < 0 (φ↑)', C_RED, 12, 'middle', True),
        _text(362, 298, 'φ_A − φ_B = U_AB = 有向面积，W = qU_AB', C_INK, 12, 'start', True),
    ])
    return _frame('PHY-EM-0008', 'φ-x 图像斜率与 Ex-x 图像面积双图对照', '静电场图像',
                  body, 'φ-x 图斜率负值等于 Ex（极值点 Ex=0）；Ex-x 图有向面积等于电势降落 Δφ = U_AB。')


def _em_0009():
    # 空腔导体静电屏蔽两类边界（腔内无电荷 vs 外壳接地）
    body = '\n    '.join([
        _panel(26, 66, 306, 254, '① 腔内无电荷：屏蔽外电场（内外均隔绝）'),
        # 外部平行电场线
        _arrow(44, 126, 312, 126, 'blue', width=1.8),
        _arrow(44, 250, 312, 250, 'blue', width=1.8),
        _arrow(44, 188, 114, 188, 'blue', width=1.8),
        _arrow(242, 188, 312, 188, 'blue', width=1.8),
        # 金属壳圆环
        '<circle cx="178" cy="188" r="64" fill="#cbd5e1" stroke="#334155" stroke-width="2"/>',
        '<circle cx="178" cy="188" r="42" fill="#ffffff" stroke="#334155" stroke-width="1.6"/>',
        _text(124, 192, '−', C_BLUE, 14, 'middle', True),
        _text(232, 192, '+', C_RED, 14, 'middle', True),
        _text(178, 184, 'E内 = 0', C_TEAL, 13.5, 'middle', True),
        _text(178, 204, '等势体', C_MUTED, 12, 'middle'),
        _text(42, 290, '外表面感应电荷完全抵消外电场', C_INK, 12, 'start', True),
        _text(42, 308, '→ 腔内场强恒为零（屏蔽外界影响）', C_TEAL, 12, 'start', True),

        _panel(344, 66, 310, 254, '② 腔内有 +q 且外壳接地：屏蔽内电荷'),
        # 金属壳圆环
        '<circle cx="482" cy="184" r="62" fill="#cbd5e1" stroke="#334155" stroke-width="2"/>',
        '<circle cx="482" cy="184" r="40" fill="#ffffff" stroke="#334155" stroke-width="1.6"/>',
        _charge(482, 184, '+', '+q', r=10),
        # 内表面 -q，外表面接地符号，电荷导走
        _text(452, 188, '−', C_BLUE, 13, 'middle', True),
        _text(512, 188, '−', C_BLUE, 13, 'middle', True),
        # 接地线与接地符号
        _line(544, 184, 594, 184, C_INK, 2.2),
        _line(594, 184, 594, 214, C_INK, 2.2),
        _line(578, 214, 610, 214, C_INK, 2.2),
        _line(584, 222, 604, 222, C_INK, 2),
        _line(590, 230, 598, 230, C_INK, 1.8),
        _text(594, 174, '外壳接地', C_TEAL, 12, 'middle', True),
        _text(594, 250, 'φ壳 = 0', C_TEAL, 12, 'middle', True),
        _text(360, 290, '外壳未接地：外表面带 +q，腔外有场', C_RED, 12, 'start', True),
        _text(360, 308, '外壳接地后：外表面净电荷=0，腔外 E=0', C_TEAL, 12, 'start', True),
    ])
    return _frame('PHY-EM-0009', '空腔导体静电屏蔽的两类边界条件', '静电平衡与屏蔽',
                  body, '腔内无电荷时可屏蔽外电场；腔内有电荷时，外壳必须接地才能屏蔽内部对腔外影响。')


def _em_0012():
    # Q-U 图像面积 ½QU 与恒压充电电源做功 QU 一半发热对比
    body = '\n    '.join([
        _panel(26, 66, 306, 254, 'Q-U 线性图：面积推导电容储能 E_C'),
        _axes(68, 268, 212, 158, 'U', 'Q'),
        # 矩形 QU 背景框 + 三角形 ½QU 填充
        '<rect x="68" y="138" width="186" height="130" fill="#fee2e2" fill-opacity="0.45" stroke="#b04437" stroke-width="1.4" stroke-dasharray="4,3"/>',
        '<polygon points="68,268 254,138 254,268" fill="#dbeafe" fill-opacity="0.85"/>',
        _line(68, 268, 254, 138, C_BLUE, 2.8),
        _text(254, 286, 'U', C_BLUE, 12.5, 'middle', True),
        _text(58, 142, 'Q', C_BLUE, 12.5, 'end', True),
        _text(196, 234, 'E_C = ½QU', C_BLUE, 13, 'middle', True),
        _text(128, 168, '发热损 ½QU', C_RED, 12.5, 'middle', True),
        _text(44, 308, '斜率 C = Q/U；微元 dW = U dq', C_INK, 12, 'start', True),

        _panel(344, 66, 310, 254, '恒压电源充电能量账本（极易丢一半！）'),
        # 矩形条对比
        _text(362, 114, '恒压电源 U 搬运电荷 Q 总做功：', C_INK, 12.5, 'start', True),
        '<rect x="362" y="128" width="272" height="34" rx="5" fill="#fff7ed" stroke="#bd5d15" stroke-width="1.8"/>',
        _text(498, 149.5, 'W电源 = Q U = C U²', C_ORANGE, 13, 'middle', True),
        _arrow(498, 164, 498, 184, 'slate', width=2),
        # 平分两块
        '<rect x="362" y="188" width="132" height="52" rx="6" fill="#dbeafe" stroke="#1268b3" stroke-width="1.8"/>',
        _text(428, 210, '存入电容储能', C_BLUE, 12, 'middle', True),
        _text(428, 230, 'E_C = ½QU', C_BLUE, 13, 'middle', True),
        '<rect x="502" y="188" width="132" height="52" rx="6" fill="#fee2e2" stroke="#b04437" stroke-width="1.8"/>',
        _text(568, 210, '回路焦耳生热', C_RED, 12, 'middle', True),
        _text(568, 230, 'Q热 = ½QU', C_RED, 13, 'middle', True),
        _text(362, 270, '电容储能等价三式：', C_INK, 12.5, 'start', True),
        _text(362, 294, 'E_C = ½QU = ½CU² = Q²/(2C)', C_TEAL, 12.5, 'start', True),
    ])
    return _frame('PHY-EM-0012', 'Q-U 图像储能 ½QU 与充电一半发热账本', '电容器能量',
                  body, 'Q-U 面积得 E_C = ½QU = ½CU² = Q²/(2C)；恒压充电时电源做功 QU，恰一半变成焦耳热。')


def _em_0015():
    # 重力与电场力合成等效重力 g′ 竖直圆周极值点图
    # 设 mg 向下，qE 向右，比例 4:3 -> g' 与竖直方向夹角 37° (右下方向)
    # 圆心 (198, 188), 半径 R = 82
    cx, cy, R = 198, 188, 82
    ux, uy = 0.6, 0.8  # 等效重力方向 (向右偏下 37°)
    ax, ay = cx - R * ux, cy - R * uy  # 等效最高点 A' (148.8, 122.4)
    bx, by = cx + R * ux, cy + R * uy  # 等效最低点 B' (247.2, 253.6)

    body = '\n    '.join([
        _panel(26, 66, 356, 254, "复合场圆周：沿等效重力 g' 找物理极值点"),
        f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="none" stroke="{C_SLATE}" stroke-width="2" stroke-dasharray="6,4"/>',
        # 水平电场提示箭
        _arrow(44, 146, 94, 146, 'blue', width=2),
        _text(69, 136, 'E', C_BLUE, 12.5, 'middle', True),
        # 物理轴 A' - O - B'
        _line(ax, ay, bx, by, C_RED, 1.8, '5,3'),
        '<circle cx="198" cy="188" r="3.5" fill="#173047"/>',
        _text(186, 198, 'O', C_INK, 12, 'end', True),
        # 最高点 A' 与 最低点 B'
        f'<circle cx="{ax:.1f}" cy="{ay:.1f}" r="7" fill="#fee2e2" stroke="{C_RED}" stroke-width="2"/>',
        _text(ax - 12, ay - 8, "A' (等效最高点)", C_RED, 12, 'end', True),
        f'<circle cx="{bx:.1f}" cy="{by:.1f}" r="8" fill="#d1fae5" stroke="{C_TEAL}" stroke-width="2"/>',
        _text(bx + 12, by + 12, "B' (等效最低点)", C_TEAL, 12, 'start', True),
        # 在 O 点右侧画 mg 与 qE 合成 mg'
        _arrow(310, 120, 310, 184, 'red', width=2.2),
        _text(302, 160, 'mg', C_RED, 12, 'end', True),
        _arrow(310, 184, 356, 184, 'blue', width=2.2),
        _text(336, 200, 'qE', C_BLUE, 12, 'middle', True),
        _arrow(310, 120, 356, 184, 'purple', width=2.8),
        _text(344, 146, "mg'", C_PURPLE, 13, 'start', True),

        _panel(394, 66, 260, 254, '等效场替换法则'),
        _text(408, 114, '1. 合成等效重力加速度：', C_INK, 12.5, 'start', True),
        _text(408, 138, "g' = √[g² + (qE/m)²]", C_PURPLE, 13, 'start', True),
        _line(408, 156, 636, 156, C_BORDER, 1),
        _text(408, 182, "2. 物理最高点 A'（反向 g' 端）：", C_RED, 12.5, 'start', True),
        _text(408, 204, '• 轻绳过顶临界：v_min = √(g′R)', C_INK, 12),
        _text(408, 224, '• 全程速率最小、绳张力最小', C_MUTED, 12),
        _line(408, 240, 636, 240, C_BORDER, 1),
        _text(408, 264, "3. 物理最低点 B'（顺着 g' 端）：", C_TEAL, 12.5, 'start', True),
        _text(408, 286, '• 全程速率最大、绳张力最大', C_TEAL, 12),
        _text(408, 306, '• 也是摆球静止的平衡位置', C_MUTED, 12),
    ])
    return _frame('PHY-EM-0015', '等效重力场与竖直圆周物理极值点', '复合场等效重力',
                  body, "合成为等效重力 mg'：顺 g' 为最低点(速率最大)，逆 g' 为最高点(临界 √(g'R))。")


def _em_0016():
    # I=nqSv 导体圆柱微元载流子漂移模型
    body = '\n    '.join([
        _panel(26, 66, 396, 254, '金属导体微元：Δt 时间内通过截面 S 的自由电子柱'),
        # 圆柱导体
        '<ellipse cx="86" cy="186" rx="16" ry="52" fill="#e2e8f0" stroke="#334155" stroke-width="2"/>',
        _line(86, 134, 366, 134, C_SLATE, 2.2),
        _line(86, 238, 366, 238, C_SLATE, 2.2),
        '<ellipse cx="366" cy="186" rx="16" ry="52" fill="#dbeafe" fill-opacity="0.7" stroke="#1268b3" stroke-width="2.2"/>',
        # 微元柱左界 (216)
        '<ellipse cx="216" cy="186" rx="16" ry="52" fill="#eff6ff" fill-opacity="0.6" stroke="#087f80" stroke-width="1.8" stroke-dasharray="4,3"/>',
        _text(366, 258, '截面 S', C_BLUE, 12.5, 'middle', True),
        # 长度 l = vΔt 标尺
        _arrow(216, 114, 366, 114, 'teal', width=2, double=True),
        _text(291, 106, 'l = v·Δt', C_TEAL, 12.5, 'middle', True),
        # 电子漂移箭头
        '<circle cx="258" cy="166" r="8" fill="#dbeafe" stroke="#1268b3" stroke-width="1.6"/>',
        _text(258, 170, 'e⁻', C_BLUE, 12, 'middle', True),
        _arrow(268, 166, 314, 166, 'blue', width=2),
        '<circle cx="294" cy="206" r="8" fill="#dbeafe" stroke="#1268b3" stroke-width="1.6"/>',
        _text(294, 210, 'e⁻', C_BLUE, 12, 'middle', True),
        _arrow(304, 206, 350, 206, 'blue', width=2),
        _text(330, 196, 'v', C_BLUE, 12.5, 'middle', True),
        # 电流方向标注
        _arrow(110, 186, 180, 186, 'red', width=2.4),
        _text(145, 174, 'E / I 方向', C_RED, 12, 'middle', True),
        _text(216, 294, '微元体积 V = S·l = S·v·Δt', C_INK, 12.5, 'middle', True),

        _panel(434, 66, 220, 254, '微观表达式推导与三速率'),
        _text(448, 110, '1. 柱内总自由电荷数：', C_INK, 12, 'start', True),
        _text(448, 130, 'N = n·V = n·S·v·Δt', C_TEAL, 12, 'start', True),
        _text(448, 152, '2. Δt 内通过截面的电量：', C_INK, 12, 'start', True),
        _text(448, 172, 'ΔQ = N·q = nqSvΔt', C_BLUE, 12, 'start', True),
        _text(448, 198, '⟹ I = ΔQ/Δt = n q S v', C_RED, 13.5, 'start', True),
        _line(448, 214, 636, 214, C_BORDER, 1),
        _text(448, 236, '三速率悬殊对比：', C_INK, 12, 'start', True),
        _text(448, 258, '• 电场传播 c ≈ 3×10⁸ m/s', C_RED, 12),
        _text(448, 278, '• 热运动 v热 ≈ 10⁵ m/s', C_MUTED, 12),
        _text(448, 298, '• 定向漂移 v ≈ 10⁻⁴ m/s', C_BLUE, 12, 'start', True),
    ])
    return _frame('PHY-EM-0016', '电流微观表达式 I = nqSv 圆柱微元模型', '恒定电流微观机制',
                  body, '由微元柱体积 V = SvΔt 得 I = nqSv；闭合瞬间是电场以光速 c 传遍全线，非电子跑全程。')


def _em_0018():
    # 非线性小灯泡 I-U 曲线割线斜率 1/R 演化图
    body = '\n    '.join([
        _panel(26, 66, 376, 254, '非线性小灯泡 I-U 曲线（割线斜率 = I/U = 1/R）'),
        _axes(68, 282, 304, 172, 'U / V', 'I / A'),
        # 向下弯的曲线（I 增长越来越慢）
        '<path d="M 68 282 Q 145 142, 344 132" fill="none" stroke="#1268b3" stroke-width="3"/>',
        # 两工作点 P1(148, 190), P2(288, 140)
        '<circle cx="148" cy="190" r="5" fill="#087f80"/>',
        '<circle cx="288" cy="140" r="5" fill="#b04437"/>',
        _line(68, 282, 148, 190, C_TEAL, 1.8, '5,3'),
        _line(68, 282, 288, 140, C_RED, 1.8, '5,3'),
        _text(154, 178, 'P₁ (U₁, I₁)', C_TEAL, 12, 'start', True),
        _text(286, 128, 'P₂ (U₂, I₂)', C_RED, 12, 'middle', True),
        _text(136, 232, 'k₁ = I₁/U₁', C_TEAL, 12, 'start', True),
        _text(224, 210, 'k₂ = I₂/U₂ < k₁', C_RED, 12, 'start', True),
        _text(224, 298, '向 U 轴弯曲 → 割线变缓 → R 随温度↑而↑', C_INK, 12, 'middle', True),

        _panel(414, 66, 240, 254, '核心辨析：看割线还是看切线？'),
        '<rect x="428" y="106" width="212" height="58" rx="6" fill="#fef2f2" stroke="#fecaca"/>',
        _text(534, 128, '绝对求法：R = U / I', C_RED, 13.5, 'middle', True),
        _text(534, 150, '必须看“原点到该点割线斜率”的倒数！', C_INK, 12, 'middle'),
        _text(428, 194, '切忌误区：不能用曲线切线斜率', C_RED, 12, 'start', True),
        _text(428, 214, 'ΔI/ΔU 来算某一工作状态的电阻！', C_RED, 12, 'start'),
        _line(428, 232, 636, 232, C_BORDER, 1),
        _text(428, 256, '反向曲线（热敏电阻）：', C_TEAL, 12, 'start', True),
        _text(428, 276, '向 I 轴弯曲 → 割线变陡 → R 减小', C_TEAL, 12, 'start'),
        _text(428, 298, '图线交点：与电源 U-I 线交点即工作点', C_BLUE, 12, 'start', True),
    ])
    return _frame('PHY-EM-0018', '非线性伏安特性 I-U 曲线割线斜率演化', '欧姆定律与伏安特性',
                  body, '在 I-U 图中某点电阻 R = U/I 等于该点与原点连线（割线）斜率的倒数，不是切线斜率的倒数。')


def _em_0019():
    # 等势节点标色识别混联电路图
    body = '\n    '.join([
        _panel(26, 66, 306, 254, '① 原图：含跨接导线的混乱电路'),
        # 典型三电阻并联跨接图：左节点 A -> R1 -> B -> R2 -> A? 标准 A--R1--C--R2--B 与跨线 A-C? 等价：A连R1, R2, R3
        # 主干：P1(68,184) -- R1(118) -- P2(168) -- R2(218) -- P3(268) -- R3? 改成经典三电阻并联：
        # 节点1 x=76, 节点2 x=136, 节点3 x=196, 节点4 x=256，上面跨线连1-3，下面跨线连2-4 -> 1,3同A，2,4同B -> R1,R2,R3 全并联！
        _line(52, 184, 304, 184, C_INK, 2.2),
        _resistor(106, 184, True, 'R₁', C_INK),
        _resistor(176, 184, True, 'R₂', C_INK),
        _resistor(246, 184, True, 'R₃', C_INK),
        # 跨接导线：上跨线连接 x=70 与 x=212 (蓝 A)；下跨线连接 x=142 与 x=282 (红 B)
        _polyline([(70, 184), (70, 124), (212, 124), (212, 184)], C_BLUE, 2.4),
        _polyline([(142, 184), (142, 244), (282, 244), (282, 184)], C_RED, 2.4),
        # 节点圆点标色
        '<circle cx="70" cy="184" r="5" fill="#1268b3"/><circle cx="212" cy="184" r="5" fill="#1268b3"/>',
        '<circle cx="142" cy="184" r="5" fill="#b04437"/><circle cx="282" cy="184" r="5" fill="#b04437"/>',
        _text(62, 170, 'A', C_BLUE, 13, 'end', True),
        _text(212, 116, '等势线 A (同色)', C_BLUE, 12, 'middle', True),
        _text(142, 264, '等势线 B (同色)', C_RED, 12, 'middle', True),
        _text(290, 170, 'B', C_RED, 13, 'start', True),
        _text(178, 298, '无电阻导线直接相连的节点电势相等！', C_INK, 12, 'middle', True),

        _panel(344, 66, 310, 254, '② 拉直重画：一眼识别三电阻并联'),
        # 左竖排节点 A(412), 右竖排节点 B(586)
        _line(372, 184, 412, 184, C_BLUE, 2.4),
        _line(586, 184, 626, 184, C_RED, 2.4),
        _line(412, 126, 412, 242, C_BLUE, 2.4),
        _line(586, 126, 586, 242, C_RED, 2.4),
        # 三条横支路
        _line(412, 126, 586, 126, C_INK, 2),
        _line(412, 184, 586, 184, C_INK, 2),
        _line(412, 242, 586, 242, C_INK, 2),
        _resistor(499, 126, True, 'R₁ (A↔B)', C_INK),
        _resistor(499, 184, True, 'R₂ (B↔A)', C_INK),
        _resistor(499, 242, True, 'R₃ (A↔B)', C_INK),
        '<circle cx="412" cy="184" r="5" fill="#1268b3"/><circle cx="586" cy="184" r="5" fill="#b04437"/>',
        _text(382, 174, 'A', C_BLUE, 13, 'middle', True),
        _text(616, 174, 'B', C_RED, 13, 'middle', True),
        _text(499, 282, '三个电阻两端均为 (A, B) ⟹ 纯并联！', C_TEAL, 12.5, 'middle', True),
        _text(499, 304, '1/R总 = 1/R₁ + 1/R₂ + 1/R₃', C_BLUE, 12.5, 'middle', True),
    ])
    return _frame('PHY-EM-0019', '等势节点标色法识别复杂串并联', '等效电路化简',
                  body, '理想导线连通各点电势相等；等势节点标色并按节点重排即可一眼看清串并联关系。')


def _em_0024():
    # 直流稳态电容去路与桥式节点电势差计算图
    body = '\n    '.join([
        _panel(26, 66, 376, 254, '桥式直流稳态电路（电容视作断路，节点标电势）'),
        # 电源在底部: (90, 262) 到 (340, 262), O 点在右侧负极 (340, 262)
        _polyline([(90, 262), (90, 118), (340, 118), (340, 262)], C_INK, 2.2),
        _line(90, 190, 340, 190, C_INK, 2.2),
        _battery(215, 262, True, 'E (内阻 r=0)', C_INK),
        # 四个电阻：上支路 R1, R2；下支路 R3, R4
        _resistor(150, 118, True, 'R₁', C_BLUE),
        _resistor(280, 118, True, 'R₂', C_BLUE),
        _resistor(150, 190, True, 'R₃', C_TEAL),
        _resistor(280, 190, True, 'R₄', C_TEAL),
        # 电容跨接 M(215, 118) - N(215, 190)
        _line(215, 118, 215, 190, C_RED, 2.2),
        _capacitor(215, 154, False, 'C', C_RED),
        '<circle cx="215" cy="118" r="4.5" fill="#1268b3"/>',
        '<circle cx="215" cy="190" r="4.5" fill="#087f80"/>',
        '<circle cx="340" cy="262" r="4.5" fill="#173047"/>',
        _text(215, 106, 'M (φ_M)', C_BLUE, 12, 'middle', True),
        _text(215, 210, 'N (φ_N)', C_TEAL, 12, 'middle', True),
        _text(82, 278, '正极 φ = E', C_RED, 12, 'start', True),
        _text(348, 278, 'O (φ_O=0)', C_INK, 12, 'end', True),
        _text(215, 304, '稳态无电流过 C：R₁与R₂串联，R₃与R₄串联', C_MUTED, 12, 'middle'),

        _panel(414, 66, 240, 254, '选零势点算电势三步法'),
        _text(428, 112, '① 拆去电容支路求各支路分压：', C_INK, 12, 'start', True),
        _text(428, 134, 'φ_M − φ_O = [R₂/(R₁+R₂)] E', C_BLUE, 12, 'start', True),
        _text(428, 156, 'φ_N − φ_O = [R₄/(R₃+R₄)] E', C_TEAL, 12, 'start', True),
        _line(428, 172, 636, 172, C_BORDER, 1),
        _text(428, 196, '② 求电容两端电势差：', C_INK, 12, 'start', True),
        _text(428, 218, 'U_C = |φ_M − φ_N|', C_RED, 13, 'start', True),
        _text(428, 240, '电势高者接正电荷 +Q = CU_C', C_RED, 12, 'start'),
        _line(428, 258, 636, 258, C_BORDER, 1),
        _text(428, 282, '③ 开关切换后电量变化：', C_INK, 12, 'start', True),
        _text(428, 302, "ΔQ = |Q' − Q|（极性反转则相加）", C_ORANGE, 12, 'start', True),
    ])
    return _frame('PHY-EM-0024', '含电容桥式稳态电路与节点电势法', '直流含容电路',
                  body, '直流稳态时电容支路相当于断路；跨接在两支路中间节点的电容，应先定零势点再算 φ_M − φ_N。')


def _em_0025():
    # 表头并联分流改电流表 vs 串联分压改电压表原理图
    body = '\n    '.join([
        _panel(26, 66, 306, 254, '① 改装大量程电流表：并联小电阻 R并'),
        # 并联支路
        _line(48, 174, 96, 174, C_INK, 2.2),
        _line(96, 136, 96, 212, C_INK, 2.2),
        _line(258, 136, 258, 212, C_INK, 2.2),
        _line(258, 174, 306, 174, C_INK, 2.2),
        _line(96, 136, 258, 136, C_BLUE, 2),
        _meter(177, 136, 'G', C_BLUE),
        _text(177, 114, '表头 (I_g, R_g)', C_BLUE, 12, 'middle', True),
        _line(96, 212, 258, 212, C_TEAL, 2),
        _resistor(177, 212, True, 'R并', C_TEAL),
        _arrow(52, 162, 88, 162, 'red', width=2),
        _text(70, 152, 'I = nI_g', C_RED, 12, 'middle', True),
        _text(177, 256, 'I_g R_g = (I − I_g) R并', C_INK, 12.5, 'middle', True),
        _text(177, 280, '⟹ R并 = R_g / (n − 1)  （n = I/I_g）', C_TEAL, 12.5, 'middle', True),
        _text(177, 304, '总内阻 R_A = R_g / n （极小）', C_MUTED, 12, 'middle'),

        _panel(344, 66, 310, 254, '② 改装大量程电压表：串联大电阻 R串'),
        _line(372, 168, 626, 168, C_INK, 2.2),
        _meter(446, 168, 'G', C_BLUE),
        _resistor(552, 168, True, 'R串', C_ORANGE),
        _text(446, 144, 'U_g=I_g R_g', C_BLUE, 12, 'middle', True),
        _text(552, 144, 'U_串=I_g R串', C_ORANGE, 12, 'middle', True),
        _arrow(396, 206, 602, 206, 'red', width=2, double=True),
        _text(499, 224, '总电压量程 U = n U_g', C_RED, 12.5, 'middle', True),
        _text(499, 256, 'U = I_g (R_g + R串)', C_INK, 12.5, 'middle', True),
        _text(499, 280, '⟹ R串 = (n − 1) R_g  （n = U/U_g）', C_ORANGE, 12.5, 'middle', True),
        _text(499, 304, '总内阻 R_V = n R_g （极大）', C_MUTED, 12, 'middle'),
    ])
    return _frame('PHY-EM-0025', '电表改装：并联分流与串联分压原理', '电表内阻与改装',
                  body, '表头并联 R并 = R_g/(n−1) 分流改电流表；串联 R串 = (n−1)R_g 分压改电压表。')


def _em_0026():
    # 串联回路开路 vs 短路故障电表读数排查链
    body = '\n    '.join([
        _panel(26, 66, 278, 254, '串联故障标准排查电路'),
        _polyline([(60, 124), (270, 124), (270, 224), (60, 224), (60, 124)], C_INK, 2.2),
        _resistor(126, 124, True, 'R₁', C_BLUE),
        _resistor(214, 124, True, 'R₂', C_TEAL),
        _meter(270, 174, 'A', C_RED),
        _battery(165, 224, True, 'E', C_INK),
        # 电压表跨接 R1
        _polyline([(92, 124), (92, 174), (160, 174), (160, 124)], C_BLUE, 1.8),
        _meter(126, 174, 'V', C_BLUE),
        _text(165, 272, '仅看 V 读数=E 仍不能断定故障！', C_RED, 12, 'middle', True),
        _text(165, 294, '必须联合电流表 A 是否为零！', C_INK, 12, 'middle', True),

        _panel(316, 66, 338, 254, '两级证据排查链（先看 A，再看 V）'),
        '<rect x="332" y="102" width="306" height="44" rx="6" fill="#eff6ff" stroke="#1268b3"/>',
        _text(485, 121, '第一步：看干路电流表 A', C_BLUE, 12.5, 'middle', True),
        _text(485, 139, 'A = 0 → 必为某处【开路】 |  A ≠ 0 (变大) → 必为某处【短路】', C_INK, 12, 'middle'),
        _arrow(410, 148, 410, 172, 'red', width=2.2),
        _arrow(560, 148, 560, 172, 'teal', width=2.2),
        '<rect x="332" y="174" width="148" height="126" rx="7" fill="#fef2f2" stroke="#b04437"/>',
        _text(406, 196, '若 A = 0（开路）', C_RED, 12.5, 'middle', True),
        _text(406, 218, '• V 测 R₁ 得 U = E', C_INK, 12, 'middle'),
        _text(406, 238, '⟹ V 所跨 R₁ 开路', C_RED, 12, 'middle', True),
        _text(406, 264, '• V 测 R₁ 得 U = 0', C_INK, 12, 'middle'),
        _text(406, 284, '⟹ 外部 R₂ 处开路', C_RED, 12, 'middle', True),
        '<rect x="490" y="174" width="148" height="126" rx="7" fill="#ecfdf5" stroke="#087f80"/>',
        _text(564, 196, '若 A > 0（短路）', C_TEAL, 12.5, 'middle', True),
        _text(564, 218, '• V 测 R₁ 得 U = 0', C_INK, 12, 'middle'),
        _text(564, 238, '⟹ V 所跨 R₁ 短路', C_TEAL, 12, 'middle', True),
        _text(564, 264, '• V 测 R₁ 得 U = E', C_INK, 12, 'middle'),
        _text(564, 284, '⟹ 另一支 R₂ 短路', C_TEAL, 12, 'middle', True),
    ])
    return _frame('PHY-EM-0026', '串联故障排查证据链：开路 vs 短路', '电路故障分析',
                  body, '判故障必须“先电流表、后电压表”：A=0 判开路（有示数处开路），A 变大判短路（零示数处短路）。')


def _em_0027():
    # 直导线、环形电流、螺线管点叉符号与安培定则图
    body = '\n    '.join([
        _panel(26, 66, 198, 254, '① 直线电流磁场', C_BLUE),
        # 垂直纸面向里电流 ⊗
        '<circle cx="125" cy="176" r="14" fill="#dbeafe" stroke="#1268b3" stroke-width="2.2"/>',
        _text(125, 181, '×', C_BLUE, 16, 'middle', True),
        '<circle cx="125" cy="176" r="42" fill="none" stroke="#b04437" stroke-width="1.8" stroke-dasharray="5,3"/>',
        '<circle cx="125" cy="176" r="68" fill="none" stroke="#b04437" stroke-width="1.6" stroke-dasharray="5,3"/>',
        _arrow(125, 134, 134, 134, 'red', width=2),
        _arrow(125, 218, 116, 218, 'red', width=2),
        _text(125, 266, '拇指指电流 I (向里)', C_BLUE, 12, 'middle', True),
        _text(125, 286, '四指环绕 B 顺时针', C_RED, 12, 'middle', True),
        _text(125, 306, '越远磁感线越稀疏', C_MUTED, 12, 'middle'),

        _panel(236, 66, 206, 254, '② 环形电流磁场', C_TEAL),
        '<circle cx="339" cy="172" r="56" fill="none" stroke="#087f80" stroke-width="3"/>',
        # 逆时针电流箭头
        _arrow(395, 178, 395, 162, 'teal', width=2.4),
        _arrow(283, 162, 283, 178, 'teal', width=2.4),
        _text(406, 174, 'I', C_TEAL, 12.5, 'start', True),
        # 中心磁场点 (向纸外)
        '<circle cx="339" cy="172" r="10" fill="#fef2f2" stroke="#b04437" stroke-width="1.8"/>',
        '<circle cx="339" cy="172" r="3" fill="#b04437"/>',
        _text(339, 198, '环内 B 向外 (·)', C_RED, 12, 'middle', True),
        _text(339, 266, '四指沿环形电流方向', C_TEAL, 12, 'middle', True),
        _text(339, 286, '拇指指向环内 N 极(向外)', C_RED, 12, 'middle', True),
        _text(339, 306, '环外磁感线向里闭合', C_MUTED, 12, 'middle'),

        _panel(454, 66, 200, 254, '③ 通电螺线管', C_ORANGE),
        # 螺线管与内部均匀场线
        '<rect x="494" y="136" width="120" height="68" rx="6" fill="#fff7ed" stroke="#bd5d15" stroke-width="2"/>',
        *[ _line(510 + i * 22, 136, 510 + i * 22, 204, C_ORANGE, 2.4) for i in range(5) ],
        *[ _arrow(510 + i * 22, 176, 510 + i * 22, 162, 'orange', width=2) for i in range(5) ],
        _arrow(474, 170, 634, 170, 'red', width=2.4),
        _text(476, 156, 'S', C_BLUE, 13, 'middle', True),
        _text(634, 156, 'N', C_RED, 13, 'middle', True),
        _text(554, 240, '内部近似匀强磁场', C_INK, 12, 'middle', True),
        _text(554, 266, '四指顺线圈电流流向', C_ORANGE, 12, 'middle', True),
        _text(554, 286, '拇指指内部磁感线(N极)', C_RED, 12, 'middle', True),
        _text(554, 306, '× 向里 · 向外 统一规则', C_MUTED, 12, 'middle'),
    ])
    return _frame('PHY-EM-0027', '点叉符号与三类电流的安培定则', '电流的磁场',
                  body, '右手握拳统一适用：直导线拇指指电流四指绕磁场；环形/螺线管四指绕电流拇指指中心磁场(N 极)。')


def _em_0028():
    # 左手定则与弯曲导线等效长度 L_等效（起点连终点）
    body = '\n    '.join([
        _panel(26, 66, 368, 254, '弯曲通电导线的等效长度 L等效（起点 A 连终点 B）'),
        _bfield(44, 108, 372, 294, kind='x', step=42),
        _text(358, 114, 'B (向里)', C_SLATE, 12, 'end', True, halo=True),
        # 弯曲弧线/折线 A(84, 254) -> B(322, 146)
        '<path d="M 84 254 C 122 120, 210 296, 322 146" fill="none" stroke="#bd5d15" stroke-width="3.2"/>',
        _arrow(176, 214, 200, 216, 'orange', width=2.4),
        _text(192, 240, '实际电流 I 弯曲轨迹', C_ORANGE, 12, 'middle', True, halo=True),
        # 等效直弦 A -> B
        _arrow(84, 254, 318, 148, 'blue', width=2.4, dash='6,3'),
        _text(184, 174, 'L等效 = |AB|', C_BLUE, 13, 'middle', True, halo=True),
        # 安培力 F安 垂直于 AB 向左上方
        _arrow(203, 200, 165, 118, 'red', width=3.0),
        _text(160, 114, 'F安 = B I L等效', C_RED, 13, 'end', True, halo=True),
        '<circle cx="84" cy="254" r="4.5" fill="#173047"/><circle cx="322" cy="146" r="4.5" fill="#173047"/>',
        _text(74, 272, 'A(起)', C_INK, 12, 'middle', True, halo=True),
        _text(334, 142, 'B(终)', C_INK, 12, 'start', True, halo=True),

        _panel(406, 66, 248, 254, '匀强磁场中闭合线圈结论'),
        _text(420, 114, '1. 左手定则定 F安 方向：', C_INK, 12.5, 'start', True),
        _text(420, 136, 'B 穿掌心，四指指等效电流 A→B', C_BLUE, 12, 'start'),
        _text(420, 158, '拇指即 F安（必垂直于 L等效）', C_RED, 12, 'start', True),
        _line(420, 174, 636, 174, C_BORDER, 1),
        _text(420, 198, '2. 闭合通电线圈在匀强磁场：', C_INK, 12.5, 'start', True),
        # 小闭合线圈
        '<circle cx="480" cy="242" r="24" fill="#eff6ff" stroke="#1268b3" stroke-width="2"/>',
        _text(480, 246, 'I', C_BLUE, 13, 'middle', True),
        _text(520, 232, '起点 = 终点', C_TEAL, 12.5, 'start', True),
        _text(520, 252, 'L等效 = 0', C_TEAL, 12.5, 'start', True),
        _text(420, 298, '⟹ 合安培力 F合 ≡ 0（只可能转动）', C_RED, 12.5, 'start', True),
    ])
    return _frame('PHY-EM-0028', '弯曲导线安培力等效长度 L等效 = |AB|', '安培力与等效长度',
                  body, '匀强磁场中任意弯曲通电导线的安培力等于起点连向终点的直导线所受力，故闭合线圈合安培力为零。')


def _em_0029():
    # 正负电荷在磁场中左手定则四指指向对比图
    body = '\n    '.join([
        _panel(26, 66, 306, 254, '① 正电荷 +q：四指顺着速度 v 方向'),
        _bfield(48, 108, 308, 260, kind='x', step=44),
        _text(294, 114, 'B(×)', C_SLATE, 12, 'end', True, halo=True),
        _charge(74, 214, '+', '+q', r=11),
        _arrow(86, 214, 154, 214, 'blue', width=2.4),
        _text(136, 232, 'v (四指→)', C_BLUE, 12, 'middle', True, halo=True),
        _arrow(74, 202, 74, 140, 'red', width=2.6),
        _text(84, 146, 'F洛 (向上)', C_RED, 12.5, 'start', True, halo=True),
        '<path d="M 74 214 Q 180 214, 240 120" fill="none" stroke="#b04437" stroke-width="2.4" stroke-dasharray="5,3"/>',
        _text(178, 300, '四指与 v 同向 → F洛 向上偏转', C_RED, 12.5, 'middle', True),

        _panel(344, 66, 310, 254, '② 负电荷 −q：四指指向速度反方向！'),
        _bfield(368, 108, 632, 260, kind='x', step=44),
        _text(618, 114, 'B(×)', C_SLATE, 12, 'end', True, halo=True),
        _charge(394, 166, '−', '−q', r=11),
        _arrow(406, 166, 474, 166, 'blue', width=2.4),
        _text(452, 154, 'v (向右)', C_BLUE, 12, 'middle', True, halo=True),
        _arrow(382, 166, 354, 166, 'teal', width=2, dash='3,2'),
        _text(352, 144, '四指←', C_TEAL, 12, 'start', True, halo=True),
        _arrow(394, 178, 394, 242, 'red', width=2.6),
        _text(404, 238, 'F洛 (向下)', C_RED, 12.5, 'start', True, halo=True),
        '<path d="M 394 166 Q 500 166, 560 258" fill="none" stroke="#b04437" stroke-width="2.4" stroke-dasharray="5,3"/>',
        _text(499, 300, '永远 F洛 ⊥ v ⟹ 洛伦兹力永不做功！', C_BLUE, 12.5, 'middle', True),
    ])
    return _frame('PHY-EM-0029', '左手定则判正负电荷洛伦兹力与不做功性', '洛伦兹力方向',
                  body, '用左手定则时，磁感线穿掌心，四指指正电荷运动方向（或负电荷运动的反方向）；F洛 ⊥ v 永不做功。')


def _em_0032():
    # 正交电磁场速度选择器受力平衡与反向射入不偏转图
    body = '\n    '.join([
        _panel(26, 66, 396, 254, '正交电磁场速度选择器（B× 向里，E 向下）'),
        # 上下极板
        '<rect x="76" y="102" width="270" height="12" rx="2" fill="#fee2e2" stroke="#b04437" stroke-width="1.6"/>',
        '<rect x="76" y="256" width="270" height="12" rx="2" fill="#dbeafe" stroke="#1268b3" stroke-width="1.6"/>',
        _text(211, 98, '+ + + + + +  上极板', C_RED, 12, 'middle', True),
        _text(211, 284, '− − − − − −  下极板', C_BLUE, 12, 'middle', True),
        _bfield(92, 134, 336, 240, kind='x', step=42),
        _arrow(102, 122, 102, 166, 'orange', width=1.8),
        _text(110, 146, 'E', C_ORANGE, 12.5, 'start', True, halo=True),
        # 中心轴线与准直孔挡板
        _line(40, 185, 396, 185, C_MUTED, 1.3, '4,4'),
        _line(354, 114, 354, 174, C_INK, 3.5),
        _line(354, 196, 354, 256, C_INK, 3.5),
        # 粒子平衡受力
        _charge(210, 185, '+', '+q', r=11),
        _arrow(222, 185, 286, 185, 'ink', width=2.4),
        _text(288, 176, 'v₀ = E/B', C_TEAL, 12.5, 'start', True, halo=True),
        _arrow(210, 174, 210, 126, 'teal', width=2.5),
        _text(220, 136, 'F洛 = qvB', C_TEAL, 12, 'start', True, halo=True),
        _arrow(210, 196, 210, 244, 'red', width=2.5),
        _text(220, 240, 'F电 = qE', C_RED, 12, 'start', True, halo=True),
        _text(211, 306, '直穿条件：qv₀B = qE ⟹ v₀ = E/B（与 q、m 无关！）', C_INK, 12, 'middle', True),

        _panel(434, 66, 220, 254, '三大临界与陷阱辨析'),
        _text(448, 114, '1. 只选速度“大小+方向”：', C_INK, 12, 'start', True),
        _text(448, 136, '• v > E/B：qvB > qE 向上偏', C_TEAL, 12),
        _text(448, 158, '• v < E/B：qvB < qE 向下偏', C_RED, 12),
        _line(448, 176, 636, 176, C_BORDER, 1),
        _text(448, 200, '2. 若改为负电荷 −q 左入：', C_BLUE, 12, 'start', True),
        _text(448, 222, 'F电与 F洛 同时反向，照样直穿！', C_INK, 12),
        _line(448, 240, 636, 240, C_BORDER, 1),
        _text(448, 264, '3. 若从右侧孔反向射入：', C_RED, 12, 'start', True),
        _text(448, 286, 'F电不变、F洛反向 → 同侧偏转!', C_RED, 12, 'start', True),
    ])
    return _frame('PHY-EM-0032', '速度选择器受力平衡与单向通行特性', '交叉电磁场',
                  body, '速度选择器按 v = E/B 筛选速率，与电荷量、质量及正负电性无关；但反向射入时两力同向必偏转。')


def _em_0033():
    # 纯加速型质谱仪 vs 速度选择器前级质谱仪半径对比
    body = '\n    '.join([
        _panel(26, 66, 306, 254, '类型一：纯加速电压 U 前级（动能相同）'),
        # 加速区 U (左侧竖板)
        _line(66, 114, 66, 204, C_RED, 2.8),
        _line(118, 114, 118, 150, C_BLUE, 2.8),
        _line(118, 168, 118, 204, C_BLUE, 2.8),
        _text(92, 108, '加速电压 U', C_BLUE, 12, 'middle', True),
        _arrow(70, 159, 116, 159, 'ink', width=2),
        # 偏转磁场区（向里 ×，向上半圆或向下半圆；设向右入、B向里、+q向上半圆，或 B向外向下半圆）
        _bfield(134, 112, 306, 244, kind='x', step=38),
        # 粒子2 (大半径) 与 粒子1 (小半径)
        '<path d="M 118 159 A 34 34 0 0 0 118 227" fill="none" stroke="#087f80" stroke-width="2.4"/>',
        '<path d="M 118 159 A 56 56 0 0 0 118 271" fill="none" stroke="#b04437" stroke-width="2.4"/>',
        _text(162, 200, 'R₁', C_TEAL, 12, 'start', True, halo=True),
        _text(182, 232, 'R₂', C_RED, 12, 'start', True, halo=True),
        _text(44, 286, 'qU = ½mv² → R = (1/B)√(2mU/q)', C_INK, 12, 'start', True),
        _text(44, 306, '同 U 加速：R ∝ √(m/q) （平方根比）', C_RED, 12.5, 'start', True),

        _panel(344, 66, 310, 254, '类型二：先经速度选择器 v=E/B（速度相同）'),
        # 速度选择器框
        '<rect x="366" y="132" width="78" height="54" rx="4" fill="#eff6ff" stroke="#1268b3" stroke-width="1.8"/>',
        _text(405, 156, '选择器', C_BLUE, 12, 'middle', True),
        _text(405, 174, 'v=E/B', C_BLUE, 12, 'middle', True),
        _arrow(444, 159, 466, 159, 'ink', width=2),
        _bfield(468, 112, 636, 244, kind='x', step=38),
        '<path d="M 466 159 A 34 34 0 0 0 466 227" fill="none" stroke="#087f80" stroke-width="2.4"/>',
        '<path d="M 466 159 A 56 56 0 0 0 466 271" fill="none" stroke="#b04437" stroke-width="2.4"/>',
        _text(508, 200, 'R₁', C_TEAL, 12, 'start', True, halo=True),
        _text(528, 232, 'R₂', C_RED, 12, 'start', True, halo=True),
        _text(360, 286, '各粒子出射速率相同：v = E/B', C_INK, 12, 'start', True),
        _text(360, 306, '同 v 进入：R = mv/(qB) ∝ m/q （一次方比）', C_TEAL, 12.5, 'start', True),
    ])
    return _frame('PHY-EM-0033', '质谱仪两类前级：同电压加速 vs 同速选择', '质谱与同位素',
                  body, '同电压加速时粒子速度不同，打在底片半径 R ∝ √(m/q)；先经速度选择器时速率相同，R ∝ m/q。')


def _em_0035():
    # 分区电/磁组合场边界连续性与往复周期对称轨迹
    body = '\n    '.join([
        _panel(26, 66, 396, 254, '分区电/磁组合场：边界连续与几何对称周期轨迹'),
        # 分界面 x = 216
        '<rect x="42" y="102" width="174" height="202" fill="#eff6ff" fill-opacity="0.5"/>',
        '<rect x="216" y="102" width="190" height="202" fill="#f8fafc"/>',
        _bfield(234, 122, 392, 290, kind='x', step=42),
        _line(216, 102, 216, 306, C_INK, 2.2, '6,3'),
        _text(216, 316, '分界面', C_INK, 12, 'middle', True),
        _text(68, 122, 'I 区：匀强电场 E', C_BLUE, 12, 'start', True),
        _arrow(62, 146, 108, 146, 'blue', width=2),
        _text(320, 122, 'II 区：磁场 B(×)', C_SLATE, 12, 'middle', True, halo=True),
        # 从 O(72, 240) 静止/初速加速到 P(216, 240)，或斜射入磁场半圆返回
        # 设为斜着往复：从 (100, 198) 类平抛到 P(216, 160)，进入磁场 B 走半圆到 Q(216, 252) 再对称回电场！
        '<path d="M 98 206 Q 158 202, 216 156" fill="none" stroke="#1268b3" stroke-width="2.6"/>',
        '<path d="M 216 156 A 48 48 0 0 1 216 252" fill="none" stroke="#b04437" stroke-width="2.8"/>',
        '<path d="M 216 252 Q 158 206, 98 206" fill="none" stroke="#087f80" stroke-width="2.4" stroke-dasharray="5,3"/>',
        '<circle cx="216" cy="156" r="4.5" fill="#b04437"/>',
        '<circle cx="216" cy="252" r="4.5" fill="#087f80"/>',
        _text(204, 150, 'P(v,θ)', C_RED, 12, 'end', True, halo=True),
        _text(204, 266, 'Q(v,θ)', C_TEAL, 12, 'end', True, halo=True),
        _text(302, 208, '圆弧对称', C_RED, 12, 'start', True, halo=True),

        _panel(434, 66, 220, 254, '轨迹衔接三大抓手'),
        _text(448, 114, '1. 跨界衔接点（P、Q）：', C_INK, 12.5, 'start', True),
        _text(448, 136, '前一区末速度 = 后一区初速度', C_BLUE, 12, 'start', True),
        _text(448, 156, '（大小与偏转角 θ 完全连续）', C_MUTED, 12),
        _line(448, 174, 636, 174, C_BORDER, 1),
        _text(448, 198, '2. 单直边界磁场对称律：', C_RED, 12.5, 'start', True),
        _text(448, 220, '斜角 θ 射入，必以同速率 v、', C_INK, 12),
        _text(448, 240, '同倾角 θ 射出直边界！', C_RED, 12, 'start', True),
        _line(448, 258, 636, 258, C_BORDER, 1),
        _text(448, 282, '3. 总周期 T总 = t_电 + t_磁', C_TEAL, 12.5, 'start', True),
        _text(448, 302, '能量只看电场功：W_电 = qU', C_ORANGE, 12, 'start'),
    ])
    return _frame('PHY-EM-0035', '分区电/磁组合场轨迹衔接与对称性', '组合场往复运动',
                  body, '粒子跨过电/磁场分界面时速度矢量连续；磁场圆弧对直边界具有严格夹角对称性，洛伦兹力不改动能。')


def _em_0036():
    # 磁通量有效投影 BS cosθ 与平面翻转 ΔΦ=-2BS 示意
    body = '\n    '.join([
        _panel(26, 66, 306, 254, '① 有效投影面积：Φ = B · S⊥ = BS cosθ'),
        # 竖直向上 B 线
        *[_arrow(px, 246, px, 112, 'blue', width=1.8) for px in [92, 148, 204, 260]],
        _text(274, 122, 'B', C_BLUE, 13.5, 'start', True),
        # 倾斜线圈平面 (从 (96,214) 到 (248,144))
        _line(96, 214, 248, 144, C_INK, 4),
        # 水平投影 S⊥ 阴影
        _line(96, 224, 248, 224, C_TEAL, 2.6, '5,3'),
        _text(172, 242, 'S⊥ = S cosθ', C_TEAL, 12.5, 'middle', True),
        # 法线 n 与夹角 θ（注意 θ 是法线 n 与 B 的夹角！）
        _arrow(172, 179, 142, 114, 'red', width=2.2),
        _line(172, 179, 172, 114, C_MUTED, 1.3, '3,3'),
        _text(134, 114, '法线 n', C_RED, 12, 'end', True),
        _text(158, 136, 'θ', C_RED, 12, 'middle', True),
        _text(178, 286, '注意：θ 是 B 与法线 n 夹角（若与面夹角 α 则 sinα）', C_INK, 12, 'middle', True),

        _panel(344, 66, 310, 254, '② 线圈翻转 180°：ΔΦ = Φ₂ − Φ₁ = −2BS'),
        # 初态 vs 末态
        _text(422, 114, '初态：n 与 B 同向', C_BLUE, 12, 'middle', True),
        '<ellipse cx="422" cy="174" rx="46" ry="18" fill="#dbeafe" stroke="#1268b3" stroke-width="2"/>',
        _arrow(422, 224, 422, 126, 'blue', width=2.4),
        _text(422, 242, 'Φ₁ = +B·S', C_BLUE, 13, 'middle', True),

        _arrow(474, 174, 522, 174, 'orange', width=2.2),
        _text(498, 164, '翻180°', C_ORANGE, 12, 'middle', True),

        _text(576, 114, '末态：从背面穿入!', C_RED, 12, 'middle', True),
        '<ellipse cx="576" cy="174" rx="46" ry="18" fill="#fee2e2" stroke="#b04437" stroke-width="2"/>',
        _arrow(576, 224, 576, 126, 'blue', width=2.4),
        _text(576, 242, 'Φ₂ = −B·S', C_RED, 13, 'middle', True),

        '<rect x="362" y="262" width="274" height="44" rx="6" fill="#fef2f2" stroke="#fecaca"/>',
        _text(499, 288, '|ΔΦ| = |−BS − (+BS)| = 2BS（非零！）', C_RED, 12.5, 'middle', True),
    ])
    return _frame('PHY-EM-0036', '磁通量有效投影与平面翻转 2BS 法则', '磁通量及其变化',
                  body, '磁通量取决于垂直投影 S⊥，与匝数 n 无关；线圈翻转 180° 时穿入面反转，|ΔΦ| = 2BS 绝不是 0。')


def _em_0037():
    # 楞次定律“增反减同”四步方向判定链
    steps = [
        ('① 定原磁场方向 B原', '看磁铁或外部电流：向里 × 还是向外 ·', C_BLUE, C_BLUE_BG),
        ('② 判磁通量变化 ΔΦ', '原磁通量是【增大 ↑】还是【减小 ↓】', C_TEAL, C_TEAL_BG),
        ('③ 定感应磁场 B感', '“增反减同”：增大则 B感 反向，减小则同向', C_RED, C_RED_BG),
        ('④ 安培定则定 I感', '右手四指环绕线圈，拇指指向 B感 方向', C_ORANGE, C_ORANGE_BG),
    ]
    boxes = []
    for i, (st, sub, col, bg) in enumerate(steps):
        sy = 96 + i * 56
        boxes.append(f'<rect x="36" y="{sy}" width="336" height="42" rx="7" fill="{bg}" stroke="{col}" stroke-width="1.6"/>')
        boxes.append(_text(48, sy + 18, st, col, 12.5, 'start', True))
        boxes.append(_text(48, sy + 35, sub, C_INK, 12, 'start'))
        if i < 3:
            boxes.append(_arrow(204, sy + 42, 204, sy + 54, 'slate', width=2))

    body = '\n    '.join([
        _text(204, 82, '楞次定律四步方向判定主线（绝不跳步）', C_INK, 13.5, 'middle', True),
        *boxes,
        _panel(390, 66, 264, 254, '经典例示：B原(×) 正在增强'),
        '<circle cx="486" cy="178" r="54" fill="#f8fafc" stroke="#173047" stroke-width="2.6"/>',
        _bfield(454, 148, 520, 210, kind='x', step=32, color=C_BLUE),
        _text(486, 114, 'B原(×) 增大 ↑', C_BLUE, 12.5, 'middle', True),
        # 感应磁场向外 (·) 与 逆时针 I感
        '<circle cx="486" cy="178" r="10" fill="#fef2f2" stroke="#b04437" stroke-width="1.8"/>',
        '<circle cx="486" cy="178" r="3" fill="#b04437"/>',
        _text(486, 202, 'B感(·) 反向抵消', C_RED, 12, 'middle', True),
        _arrow(540, 184, 540, 166, 'orange', width=2.4),
        _text(552, 178, 'I感(逆时针)', C_ORANGE, 12, 'start', True),
        _text(404, 258, '口诀（效果等价法）：', C_INK, 12.5, 'start', True),
        _text(404, 280, '• 磁通量：增反减同', C_RED, 12, 'start', True),
        _text(404, 300, '• 相对运动：来拒去留（面积增缩减扩）', C_TEAL, 12, 'start', True),
    ])
    return _frame('PHY-EM-0037', '楞次定律“增反减同”四步方向判定链', '楞次定律',
                  body, '感应电流的磁场总是阻碍原磁通量的变化（并非反对原磁场本身）：增则反、减则同，再用右手定 I感。')


def _em_0038():
    # 感生线圈作等效电源接入内外电阻闭合回路图
    body = '\n    '.join([
        _panel(26, 66, 316, 254, '① 物理原图：仅部分面积 S有效 处变化磁场中'),
        # 外部大线圈 + 左侧局部磁场区
        '<rect x="66" y="122" width="150" height="124" rx="10" fill="#eff6ff" stroke="#1268b3" stroke-width="1.6" stroke-dasharray="5,3"/>',
        _bfield(88, 146, 198, 226, kind='x', step=36, color=C_BLUE),
        _text(141, 114, 'B(t) 变化区 (面积 S有效)', C_BLUE, 12, 'middle', True),
        # 圆形线圈跨进磁场区，右接外电阻 R
        '<circle cx="152" cy="184" r="50" fill="none" stroke="#bd5d15" stroke-width="2.6"/>',
        _line(202, 174, 290, 174, C_INK, 2.2),
        _line(202, 194, 290, 194, C_INK, 2.2),
        _line(290, 174, 290, 224, C_INK, 2.2),
        _resistor(290, 200, False, 'R', C_TEAL),
        _text(152, 254, '线圈本身总电阻 r', C_ORANGE, 12, 'middle', True),
        _text(184, 286, '注意：S 取磁场有效覆盖面积，', C_RED, 12, 'middle', True),
        _text(184, 306, '不是整个线圈外框面积！', C_RED, 12, 'middle', True),

        _panel(354, 66, 300, 254, '② 转化为等效直流闭合电路'),
        _polyline([(392, 134), (612, 134), (612, 214), (392, 214), (392, 134)], C_INK, 2.2),
        # 等效电源虚线框
        '<rect x="424" y="104" width="144" height="58" rx="6" fill="#fff7ed" stroke="#bd5d15" stroke-width="1.5" stroke-dasharray="4,3"/>',
        _battery(466, 134, True, 'E', C_RED),
        _resistor(530, 134, True, 'r', C_ORANGE),
        _text(496, 178, '等效电源 (内阻 r = 线圈电阻)', C_ORANGE, 12, 'middle', True),
        _resistor(502, 214, True, 'R外', C_TEAL),
        _text(372, 248, 'E = N |ΔB/Δt| S有效（由法拉第定律）', C_RED, 12.5, 'start', True),
        _text(372, 272, 'I = E / (R外 + r) ，U端 = I·R外', C_BLUE, 12.5, 'start', True),
        _text(372, 296, '焦耳热：Q线圈/Q总 = r / (R外 + r)', C_TEAL, 12, 'start', True),
    ])
    return _frame('PHY-EM-0038', '感生线圈作等效电源接入内外电阻回路', '法拉第电磁感应定律',
                  body, '感生电动势面积取磁场有效面积 S有效；算电流与发热需化成 (E, r) 与 R外 串联电路。')


def _em_0039():
    # 动生切割棒等效电源正负极与端电压 vs 整框平移反串零电流
    body = '\n    '.join([
        _panel(26, 66, 306, 254, '① 单棒切割：端电压 U_ab = E − Ir（非 E）'),
        _bfield(48, 108, 306, 224, kind='x', step=40),
        # 导轨与 R 与棒 ab
        _line(66, 124, 296, 124, C_INK, 2.4),
        _line(66, 212, 296, 212, C_INK, 2.4),
        _line(66, 124, 66, 212, C_INK, 2.4),
        _resistor(66, 168, False, 'R', C_TEAL),
        # 切割棒 ab (198, 118..218)
        _line(198, 118, 198, 218, C_BLUE, 5.5),
        _arrow(204, 168, 260, 168, 'red', width=2.4),
        _text(244, 158, 'v', C_RED, 13, 'middle', True, halo=True),
        # 右手定则：B× 穿掌，v 向右 → a(+) 上端高电势，b(−) 下端低电势
        _text(198, 110, 'a (+高电势)', C_RED, 12, 'middle', True, halo=True),
        _text(198, 232, 'b (−低电势)', C_BLUE, 12, 'middle', True, halo=True),
        _text(178, 260, '棒内电流 b→a（电源内部负→正）', C_INK, 12, 'middle', True),
        _text(178, 282, 'E = BLv，I = E/(R+r棒)', C_BLUE, 12, 'middle', True),
        _text(178, 304, '端电压 U_ab = I·R = E − I·r棒', C_RED, 12.5, 'middle', True),

        _panel(344, 66, 310, 254, '② 整框在匀强磁场平移：反串零电流'),
        _bfield(366, 108, 632, 224, kind='x', step=40),
        '<rect x="424" y="128" width="124" height="80" fill="none" stroke="#1268b3" stroke-width="2.8"/>',
        _arrow(552, 168, 608, 168, 'red', width=2.4),
        _text(586, 158, 'v', C_RED, 13, 'middle', True, halo=True),
        # 左右两边等效两节极性同向（对回路反串）的电池
        _text(412, 122, '+', C_RED, 13, 'middle', True, halo=True),
        _text(412, 224, '−', C_BLUE, 13, 'middle', True, halo=True),
        _text(560, 122, '+', C_RED, 13, 'middle', True, halo=True),
        _text(560, 224, '−', C_BLUE, 13, 'middle', True, halo=True),
        _text(486, 174, 'E左 = E右 = BLv', C_INK, 12, 'middle', True, halo=True),
        _text(499, 260, '两等效电源反向串联：I总 = 0', C_TEAL, 12.5, 'middle', True),
        _text(499, 282, '但上下两边仍有电势差 U = BLv ≠ 0！', C_RED, 12, 'middle', True),
        _text(499, 304, '（电压表随框平移测得 U = 0，因表边也切割）', C_MUTED, 12, 'middle'),
    ])
    return _frame('PHY-EM-0039', '动生切割棒等效电源与整框反串零电流', '动生电动势电路',
                  body, '切割棒作电源端电压 U = E−Ir；整框平移两边等势反串 I=0，但对边仍有电势差 U≠0。')


def _em_0040():
    # 绕端转动棒平均速度法与弯折杆首尾弦等效长度
    body = '\n    '.join([
        _panel(26, 66, 306, 254, '① 绕端转动棒：平均速度法 E = ½BL²ω'),
        _bfield(48, 108, 306, 240, kind='x', step=40),
        # 转轴 O(96, 198)，杆 OA 长至 (236, 136)
        '<path d="M 190 96 A 144 144 0 0 1 250 198" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4,3"/>',
        _line(96, 198, 236, 136, C_BLUE, 4.5),
        '<circle cx="96" cy="198" r="5" fill="#173047"/>',
        _text(86, 214, 'O (v=0)', C_INK, 12, 'middle', True),
        _text(244, 132, 'A (v=ωL)', C_RED, 12, 'start', True),
        # 几个微元线速度箭头成线性递增
        _arrow(142, 178, 132, 155, 'teal', width=1.8),
        _arrow(189, 157, 170, 114, 'teal', width=2.1),
        _arrow(236, 136, 208, 72, 'red', width=2.4),
        _text(146, 234, 'v(r) = ωr 线性分布', C_TEAL, 12, 'start', True, halo=True),
        _text(44, 276, 'v平均 = (0 + ωL)/2 = ½ωL', C_BLUE, 12.5, 'start', True),
        _text(44, 300, '⟹ E = B L v平均 = ½ B L² ω', C_RED, 13, 'start', True),

        _panel(344, 66, 310, 254, '② 弯折杆切割：看首尾弦长 L弦 与 v⊥'),
        _bfield(366, 108, 632, 240, kind='x', step=40),
        # 弯折杆 A(404, 216) -> C(460, 136) -> B(516, 186)
        _polyline([(404, 216), (460, 136), (516, 186)], C_ORANGE, 3.6),
        # 首尾弦 A -> B
        _line(404, 216, 516, 186, C_BLUE, 2.2, '5,3'),
        # 垂直于速度方向投影 L_有效
        _line(516, 186, 516, 216, C_MUTED, 1.3, '3,3'),
        _line(404, 216, 516, 216, C_MUTED, 1.3, '3,3'),
        _arrow(536, 174, 594, 174, 'red', width=2.5),
        _text(576, 162, 'v', C_RED, 13, 'middle', True, halo=True),
        '<circle cx="404" cy="216" r="4" fill="#173047"/><circle cx="516" cy="186" r="4" fill="#173047"/>',
        _text(394, 232, 'A', C_INK, 12, 'middle', True, halo=True),
        _text(522, 180, 'B', C_INK, 12, 'start', True, halo=True),
        _text(460, 194, 'L弦', C_BLUE, 12, 'middle', True, halo=True),
        _text(360, 276, 'L有效 = L弦 在垂直 v 和 B 方向上的投影', C_INK, 12, 'start', True),
        _text(360, 300, '绕一端转半圆弧杆：E = ½ B L弦² ω', C_TEAL, 12.5, 'start', True),
    ])
    return _frame('PHY-EM-0040', '转动棒平均速度法与弯折杆等效长度', '动生电动势拓展',
                  body, '绕端转动棒各点速率线性分布，用 ½ωL 得 E = ½BL²ω；弯折杆仅看首尾弦长投影。')


def _em_0044():
    # 非正弦阶梯波/半波削波有效值“平方—时间平均—开方”图
    body = '\n    '.join([
        _panel(26, 66, 376, 254, '非正弦分段波形（例：阶梯波 + 负向削波）'),
        _axes(64, 206, 314, 90, 't', 'i'),
        _line(64, 206, 64, 282, C_SLATE, 1.8),
        # 0..T/2 电流 +I1 (y=136), T/2..T 电流 -I2 (y=252)
        '<rect x="64" y="136" width="136" height="70" fill="#dbeafe" fill-opacity="0.55"/>',
        '<rect x="200" y="206" width="136" height="46" fill="#fee2e2" fill-opacity="0.55"/>',
        _polyline([(64, 136), (200, 136), (200, 252), (336, 252), (336, 206)], C_BLUE, 2.8),
        _text(56, 140, '+I₁', C_BLUE, 12, 'end', True),
        _text(56, 256, '−I₂', C_RED, 12, 'end', True),
        _text(200, 198, 'T/2', C_INK, 12, 'middle', True),
        _text(336, 198, 'T', C_INK, 12, 'middle', True),
        _text(200, 304, '绝不能直接算算术平均（热效应看 i²！）', C_RED, 12.5, 'middle', True),

        _panel(414, 66, 240, 254, '万能三步：平方→平均→开方'),
        _text(428, 110, '令纯电阻 R 在一周期 T 内发热量相等：', C_INK, 12, 'start', True),
        '<rect x="428" y="126" width="212" height="42" rx="6" fill="#eff6ff" stroke="#1268b3"/>',
        _text(534, 152, 'I² R T = I₁² R t₁ + I₂² R t₂', C_BLUE, 12.5, 'middle', True),
        _text(428, 194, '消去 R 除以 T 得：', C_INK, 12, 'start', True),
        _text(428, 218, 'I = √[(I₁² t₁ + I₂² t₂) / T]', C_RED, 13, 'start', True),
        _line(428, 236, 636, 236, C_BORDER, 1),
        _text(428, 260, '高频特例：二极管半波整流正弦波', C_TEAL, 12, 'start', True),
        _text(428, 282, '半周期发热量减半 → I = Im / 2', C_TEAL, 12.5, 'start', True),
        _text(428, 302, '（全波正弦才等于 Im / √2）', C_MUTED, 12, 'start'),
    ])
    return _frame('PHY-EM-0044', '非正弦分段波形有效值计算通法', '交变电流有效值',
                  body, '紧扣焦耳热等效：一周期内 I₁²t₁ + I₂²t₂ = I²T，先平方、按时间平均再开方。')


def _em_0046():
    # 发电厂—升压—高压输电线 ΔU/P损—降压—用户三段电路图
    body = '\n    '.join([
        # 三段背景色带
        '<rect x="26" y="72" width="166" height="248" rx="8" fill="#eff6ff" stroke="#bfdbfe"/>',
        _text(109, 94, '第 1 段：发电与升压', C_BLUE, 12.5, 'middle', True),
        '<rect x="200" y="72" width="280" height="248" rx="8" fill="#fff7ed" stroke="#fed7aa"/>',
        _text(340, 94, '第 2 段：高压输电线回路', C_ORANGE, 12.5, 'middle', True),
        '<rect x="488" y="72" width="166" height="248" rx="8" fill="#ecfdf5" stroke="#a7f3d0"/>',
        _text(571, 94, '第 3 段：降压与用户', C_TEAL, 12.5, 'middle', True),

        # 第1段：发电机 ~ -> 升压原边 N1
        '<circle cx="68" cy="170" r="18" fill="#ffffff" stroke="#1268b3" stroke-width="2"/>',
        _text(68, 175, '~', C_BLUE, 18, 'middle', True),
        _text(68, 206, 'U₁, P₁', C_BLUE, 12, 'middle', True),
        _polyline([(68, 152), (68, 134), (168, 134)], C_INK, 2),
        _polyline([(68, 188), (68, 206)], C_INK, 2),
        _polyline([(68, 212), (168, 212)], C_INK, 2),
        # 升压铁芯 x=174..204
        _line(174, 126, 174, 220, C_INK, 3),
        _line(182, 126, 182, 220, C_INK, 3),
        _text(158, 176, 'N₁', C_BLUE, 12, 'end', True),
        _text(198, 176, 'N₂', C_ORANGE, 12, 'start', True),
        _text(178, 238, '升压(N₂>N₁)', C_INK, 12, 'middle', True),

        # 第2段：U2, I线=I2, 输电线 R线, ΔU, P损, U3
        _line(190, 134, 484, 134, C_INK, 2.2),
        _line(190, 212, 484, 212, C_INK, 2.2),
        _resistor(340, 134, True, 'R线', C_RED, '#fef2f2'),
        _arrow(240, 124, 282, 124, 'orange', width=2.2),
        _text(261, 116, 'I₂=I线', C_ORANGE, 12, 'middle', True),
        _text(242, 174, 'U₂', C_ORANGE, 12.5, 'middle', True),
        _text(448, 174, 'U₃', C_ORANGE, 12.5, 'middle', True),
        _text(340, 174, 'ΔU = I线R线', C_RED, 12, 'middle', True),
        _text(340, 196, 'P损 = I线²R线', C_RED, 12, 'middle', True),

        # 降压铁芯 x=490..498
        _line(490, 126, 490, 220, C_INK, 3),
        _line(498, 126, 498, 220, C_INK, 3),
        _text(478, 176, 'N₃', C_ORANGE, 12, 'end', True),
        _text(512, 176, 'N₄', C_TEAL, 12, 'start', True),
        _text(494, 238, '降压(N₃>N₄)', C_INK, 12, 'middle', True),

        # 第3段：用户 R用
        _polyline([(506, 134), (608, 134), (608, 212), (506, 212)], C_INK, 2.2),
        _resistor(608, 174, False, 'R用', C_TEAL),
        _text(560, 174, 'U₄, I₄', C_TEAL, 12, 'middle', True),

        # 下方核心公式条
        '<rect x="36" y="256" width="146" height="52" rx="5" fill="#ffffff" stroke="#bfdbfe"/>',
        _text(109, 278, 'U₁/U₂ = N₁/N₂', C_BLUE, 12, 'middle', True),
        _text(109, 298, 'P₁ = P₂ = U₂I线', C_BLUE, 12, 'middle'),
        '<rect x="212" y="256" width="256" height="52" rx="5" fill="#ffffff" stroke="#fed7aa"/>',
        _text(340, 278, 'U₂ = ΔU + U₃（切忌 U₂=I线R线!）', C_RED, 12, 'middle', True),
        _text(340, 298, 'P损 = (P₁/U₂)² R线（电压翻倍损耗1/4）', C_ORANGE, 12, 'middle', True),
        '<rect x="498" y="256" width="146" height="52" rx="5" fill="#ffffff" stroke="#a7f3d0"/>',
        _text(571, 278, 'U₃/U₄ = N₃/N₄', C_TEAL, 12, 'middle', True),
        _text(571, 298, 'P₃ = P₄ = P₁−P损', C_TEAL, 12, 'middle'),
    ])
    return _frame('PHY-EM-0046', '远距离输电三段独立电路与下标规范', '远距离输电',
                  body, '分“发电升压—输电线—降压用户”三段列式：ΔU = I线R线 = U₂−U₃，P损 = I线²R线。')


def _em_0047():
    # 自感通电延时亮与断电闪亮双支路电路及 i-t 曲线
    body = '\n    '.join([
        _panel(26, 66, 294, 254, '自感双支路电路（L_A₁ 与 R_A₂ 并联）'),
        # 并联支路
        _polyline([(58, 258), (58, 122), (288, 122), (288, 258), (58, 258)], C_INK, 2.2),
        _line(58, 184, 288, 184, C_INK, 2.2),
        # 上支路：电感 L + 灯泡 A1
        _inductor(134, 122, True, 'L (自感)', C_TEAL),
        _bulb(228, 122, 'A₁', C_ORANGE, lit=False),
        # 中支路：定值 R + 灯泡 A2
        _resistor(134, 184, True, 'R', C_BLUE),
        _bulb(228, 184, 'A₂', C_ORANGE, lit=True),
        # 干路电源 + 开关 S
        _battery(130, 258, True, 'E', C_INK),
        _text(224, 246, '开关 S', C_RED, 12, 'middle', True),
        '<circle cx="206" cy="258" r="3" fill="#173047"/><circle cx="242" cy="258" r="3" fill="#173047"/>',
        _line(206, 258, 238, 246, C_RED, 2.2),
        _text(173, 304, '稳态电流：I₁ (过L) vs I₂ (过A₂)', C_INK, 12, 'middle', True),

        _panel(332, 66, 322, 254, '通电延时与断电闪亮 i-t 曲线（电流连续性）'),
        _axes(372, 206, 260, 90, 't', 'i'),
        _line(372, 206, 372, 276, C_SLATE, 1.8),
        # t=0 闭合：I2 瞬间跳到稳态；I1 慢慢上升到 I1稳 (> I2稳)
        _polyline([(372, 206), (372, 174), (506, 174)], C_BLUE, 2.2, '5,3'),
        '<path d="M 372 206 Q 422 132, 506 132" fill="none" stroke="#087f80" stroke-width="2.8"/>',
        # t=t0 断开开关 S：线圈电流连续，从 +I1稳 开始反向流过 A2 (在图上显示突跳至 I1稳)
        _line(506, 110, 506, 272, C_RED, 1.4, '4,3'),
        _text(506, 288, 't₀(断S)', C_RED, 12, 'middle', True),
        # 断电后流过 A2 反向电流（从 -I1稳 衰减到 0）
        '<path d="M 506 270 Q 546 218, 616 208" fill="none" stroke="#b04437" stroke-width="2.8"/>',
        _text(448, 126, 'I₁(过L) 渐升', C_TEAL, 12, 'middle', True),
        _text(448, 166, 'I₂(过A₂) 瞬亮', C_BLUE, 12, 'middle', True),
        _text(576, 252, 'A₂ 反向流过 I₁', C_RED, 12, 'middle', True),
        _text(494, 306, '若稳态 I₁ > I₂，断电瞬间 A₂ 必闪亮一下再灭！', C_RED, 12, 'middle', True),
    ])
    return _frame('PHY-EM-0047', '自感电流连续性：通电延时与断电闪亮', '自感现象',
                  body, '电感电流不能突变：通电瞬间线圈视作断路；断电线圈维持原流向，I₁ > I₂ 时 A₂ 闪亮。')


def _em_0049():
    # LC 电磁振荡一个周期四阶段电荷电流与电场/磁场能接力
    stages = [
        ('0 → T/4 正向放电', 'q↓  i↑（反向阻）', 'E电 → E磁', C_BLUE, C_BLUE_BG),
        ('T/4 → T/2 反向充电', 'q↑  i↓（感生推）', 'E磁 → E电', C_TEAL, C_TEAL_BG),
        ('T/2 → 3T/4 反向放电', 'q↓  i↑（反向阻）', 'E电 → E磁', C_ORANGE, C_ORANGE_BG),
        ('3T/4 → T 正向充电', 'q↑  i↓（感生推）', 'E磁 → E电', C_RED, C_RED_BG),
    ]
    cards = []
    for i, (st, qi, en, col, bg) in enumerate(stages):
        x = 28 + i * 158
        cards.append(f'<rect x="{x}" y="98" width="150" height="142" rx="8" fill="{bg}" stroke="{col}" stroke-width="1.6"/>')
        cards.append(_text(x + 75, 118, st, col, 12, 'middle', True))
        # 小 LC 示意图
        cards.append(f'<rect x="{x + 30}" y="132" width="90" height="52" rx="4" fill="#ffffff" stroke="{C_SLATE}" stroke-width="1.4"/>')
        cards.append(_line(x + 62, 124, x + 62, 140, C_BLUE, 2.2))
        cards.append(_line(x + 68, 124, x + 68, 140, C_BLUE, 2.2))
        cards.append(_inductor(x + 75, 184, True, '', C_TEAL))
        # 电流箭头方向：前两阶段顺时针，后两阶段逆时针
        if i < 2:
            cards.append(_arrow(x + 90, 132, x + 114, 132, 'red', width=1.8))
        else:
            cards.append(_arrow(x + 114, 132, x + 90, 132, 'red', width=1.8))
        cards.append(_text(x + 75, 212, qi, C_INK, 12, 'middle', True))
        cards.append(_text(x + 75, 232, en, col, 12, 'middle', True))

    body = '\n    '.join([
        _text(340, 82, 'LC 振荡电路周期 T = 2π√(LC)，每阶段历时 T/4（能量转化周期为 T/2）', C_INK, 13, 'middle', True),
        *cards,
        '<rect x="28" y="250" width="624" height="72" rx="8" fill="#f8fafc" stroke="#dce7ed"/>',
        _text(44, 274, '同步反相律（切忌弄混）：', C_RED, 12.5, 'start', True),
        _text(218, 274, '• 电荷量 q、板间电压 u、电场能 E电 同达极大，此时电流 i = 0（充电完毕）', C_INK, 12, 'start'),
        _text(218, 298, '• 电流 i、磁通量 Φ、磁场能 E磁 同达极大，此时 q = 0（放电完毕）', C_BLUE, 12, 'start', True),
    ])
    return _frame('PHY-EM-0049', 'LC 电磁振荡一周期四阶段能量接力', '电磁振荡',
                  body, 'LC 中 q、u、E电 同步，i、B、E磁 同步，二者差 T/4：充电毕 E电最大 i=0，放电毕 E磁最大 q=0。')


def _em_0050():
    # 电磁波谱由无线电波到 γ 射线波长频率排列图
    bands = [
        ('无线电波', '广播/通信', '#eff6ff', C_BLUE),
        ('微波', '雷达/Wi-Fi', '#dbeafe', C_BLUE),
        ('红外线', '热效应/遥控', '#fee2e2', C_RED),
        ('可见光', '红橙黄绿蓝靛紫', '#fef3c7', C_ORANGE),
        ('紫外线', '荧光/杀菌', '#ede9fe', C_PURPLE),
        ('X 射线', '医学透视', '#e2e8f0', C_SLATE),
        ('γ 射线', '核辐射穿透', '#f1f5f9', C_INK),
    ]
    rects = []
    bw = 86
    for i, (name, app, bg, col) in enumerate(bands):
        bx = 38 + i * (bw + 2)
        rects.append(f'<rect x="{bx}" y="138" width="{bw}" height="78" rx="5" fill="{bg}" stroke="{col}" stroke-width="1.5"/>')
        rects.append(_text(bx + bw / 2, 166, name, col, 12.5, 'middle', True))
        rects.append(_text(bx + bw / 2, 192, app, C_INK, 12, 'middle'))

    body = '\n    '.join([
        _text(340, 82, '电磁波谱：真空中所有波段波速均相等 c = λ f ≈ 3.0 × 10⁸ m/s', C_INK, 13, 'middle', True),
        # 上方趋势箭头：左长波 → 右高频
        _arrow(610, 114, 70, 114, 'blue', width=2.6),
        _text(340, 106, '波长 λ 越来越长（衍射本领越强） ⟵', C_BLUE, 12.5, 'middle', True),
        *rects,
        _arrow(70, 240, 610, 240, 'red', width=2.6),
        _text(340, 260, '⟶ 频率 f 与光子能量 ε = hf 越来越大（穿透/电离更强）', C_RED, 12.5, 'middle', True),
        '<rect x="38" y="276" width="604" height="44" rx="6" fill="#ecfdf5" stroke="#a7f3d0"/>',
        _text(340, 302.5, '共同本性：均属横波，均可在真空中传播并发生干涉、衍射与偏振；频率 f 由波源唯一决定。', C_TEAL, 12, 'middle', True),
    ])
    return _frame('PHY-EM-0050', '电磁波谱波长与频率排列及应用', '电磁波谱',
                  body, '电磁波谱由无线电波到 γ 射线波长 λ 依次缩短、频率 f 升高，真空传播速度均为 c。')


def _em_0051():
    # 串联分压读出电路取固定电阻 R₀ 与敏感电阻 Rs 对比
    body = '\n    '.join([
        _panel(26, 66, 306, 254, '传感器串联分压电路（务必看清 V 接谁两端！）'),
        _polyline([(64, 134), (294, 134), (294, 232), (64, 232), (64, 134)], C_INK, 2.2),
        _battery(179, 232, True, 'U (恒压源)', C_INK),
        _resistor(128, 134, True, 'R₀ (定值)', C_BLUE),
        _resistor(234, 134, True, 'R_s (敏感)', C_RED),
        # 两种电压表接法示意
        _polyline([(98, 134), (98, 178), (158, 178), (158, 134)], C_BLUE, 1.8),
        _meter(128, 178, 'V₁', C_BLUE),
        _polyline([(204, 134), (204, 178), (264, 178), (264, 134)], C_RED, 1.8),
        _meter(234, 178, 'V₂', C_RED),
        _text(179, 276, '设 R_s 随光照/温度升高而减小（NTC）：', C_INK, 12, 'middle', True),
        _text(179, 298, '• V₁ 测 R₀：U₁ = [R₀/(R₀+R_s)]U → 示数增大 ↑', C_BLUE, 12, 'middle', True),
        _text(179, 314, '• V₂ 测 R_s：U₂ = U − U₁ → 示数减小 ↓', C_RED, 12, 'middle', True),

        _panel(344, 66, 310, 254, '输出电压随 R_s 变化的反向双曲线'),
        _axes(386, 276, 236, 166, 'R_s', 'U出'),
        _line(386, 132, 608, 132, C_MUTED, 1.2, '4,3'),
        _text(378, 136, 'U', C_INK, 12, 'end', True),
        # U_Rs 上升渐近 U；U_R0 从 U 下降渐近 0
        '<path d="M 386 276 Q 436 162, 606 144" fill="none" stroke="#b04437" stroke-width="2.6"/>',
        '<path d="M 386 132 Q 436 246, 606 264" fill="none" stroke="#1268b3" stroke-width="2.6"/>',
        _text(520, 168, 'U₂(接 R_s)', C_RED, 12, 'start', True),
        _text(520, 240, 'U₁(接 R₀)', C_BLUE, 12, 'start', True),
        _text(499, 302, '取 R₀ 分压与敏感电阻呈单调相反关系', C_INK, 12, 'middle', True),
    ])
    return _frame('PHY-EM-0051', '传感器串联分压读出电路换接对比', '传感器电路',
                  body, '串联分压取 R₀ 与取敏感电阻 R_s 两端电压变化趋势相反；R₀ ≈ R_s 时灵敏度最高。')


# ===========================================================================
# 三、综合专题 SYN（1 课）
# ===========================================================================

def _syn_0003():
    # 未拴连竖直弹簧最低点→平衡点(kx=mg)→原长脱离点→最高点四态图
    # 四个垂直状态排布，共用统一的高度基准线：原长线 y=178，平衡点 y=214，最低点 y=248
    body = '\n    '.join([
        # 原长虚线与平衡点虚线贯穿四列
        _line(34, 178, 648, 178, C_ORANGE, 1.5, '5,4'),
        _text(648, 172, '原长线 (x=0)', C_ORANGE, 12, 'end', True),
        _line(34, 214, 648, 214, C_TEAL, 1.5, '5,4'),
        _text(648, 208, '平衡点 (kx=mg)', C_TEAL, 12, 'end', True),
        _hatch_wall_h(36, 646, 286, down=True),

        # 状态 1：最低点 (x_max)
        _text(104, 86, '① 最低点', C_RED, 13.5, 'middle', True),
        _spring_v(104, 250, 286, coils=4, amp=6, color=C_RED),
        '<rect x="86" y="226" width="36" height="24" rx="4" fill="#fee2e2" stroke="#b04437" stroke-width="2"/>',
        _text(104, 242, 'm', C_RED, 12, 'middle', True),
        _arrow(104, 226, 104, 196, 'red', width=2.2),
        _text(114, 206, 'a向上', C_RED, 12, 'start', True),
        _text(104, 306, 'v=0，kx > mg', C_RED, 12, 'middle', True),
        _text(104, 323, '合外力向上最大', C_MUTED, 12, 'middle'),

        # 状态 2：平衡点 (kx=mg)
        _text(258, 86, '② 平衡点', C_TEAL, 13.5, 'middle', True),
        _spring_v(258, 214, 286, coils=5, amp=6, color=C_TEAL),
        '<rect x="240" y="190" width="36" height="24" rx="4" fill="#d1fae5" stroke="#087f80" stroke-width="2"/>',
        _text(258, 206, 'm', C_TEAL, 12, 'middle', True),
        _arrow(258, 190, 258, 152, 'teal', width=2.4),
        _text(268, 162, 'v最大', C_TEAL, 12, 'start', True),
        _text(258, 306, 'kx = mg，a = 0', C_TEAL, 12, 'middle', True),
        _text(258, 323, '速率达到最大值！', C_TEAL, 12, 'middle', True),

        # 状态 3：原长脱离点 (x=0, N=0)
        _text(412, 86, '③ 原长脱离点', C_ORANGE, 13.5, 'middle', True),
        _spring_v(412, 178, 286, coils=6, amp=6, color=C_ORANGE),
        '<rect x="394" y="150" width="36" height="24" rx="4" fill="#fff7ed" stroke="#bd5d15" stroke-width="2"/>',
        _text(412, 166, 'm', C_ORANGE, 12, 'middle', True),
        _arrow(412, 150, 412, 118, 'orange', width=2.2),
        _text(422, 128, 'v>0', C_ORANGE, 12, 'start', True),
        _text(412, 306, 'x=0，N=0 刚脱离', C_ORANGE, 12, 'middle', True),
        _text(412, 323, 'a = g 向下（非零）', C_RED, 12, 'middle', True),

        # 状态 4：最高点 (v=0)
        _text(566, 86, '④ 最高点', C_BLUE, 13.5, 'middle', True),
        _spring_v(566, 178, 286, coils=6, amp=6, color=C_MUTED),
        '<rect x="548" y="100" width="36" height="24" rx="4" fill="#dbeafe" stroke="#1268b3" stroke-width="2"/>',
        _text(566, 116, 'm', C_BLUE, 12, 'middle', True),
        _arrow(566, 124, 566, 152, 'red', width=2.2),
        _text(576, 144, 'mg', C_RED, 12, 'start', True),
        _text(566, 306, '脱离后竖直上抛', C_BLUE, 12, 'middle', True),
        _text(566, 323, 'v=0，a = g 向下', C_BLUE, 12, 'middle', True),
    ])
    return _frame('PHY-SYN-0003', '未拴连竖直弹簧上升四态：平衡点 vs 脱离点', '弹簧临界分离',
                  body, '未拴连弹簧只能推不能拉：物块在平衡点 kx=mg 处速度最大，到达原长 x=0 且 N=0 时才与弹簧脱离。')


# ===========================================================================
# 四、调度表与统一导出接口
# ===========================================================================

RENDERERS = {
    'PHY-MECH-0001': _mech_0001,
    'PHY-MECH-0002': _mech_0002,
    'PHY-MECH-0004': _mech_0004,
    'PHY-MECH-0007': _mech_0007,
    'PHY-MECH-0008': _mech_0008,
    'PHY-MECH-0013': _mech_0013,
    'PHY-MECH-0014': _mech_0014,
    'PHY-MECH-0015': _mech_0015,
    'PHY-MECH-0016': _mech_0016,
    'PHY-MECH-0017': _mech_0017,
    'PHY-MECH-0019': _mech_0019,
    'PHY-MECH-0022': _mech_0022,
    'PHY-MECH-0023': _mech_0023,
    'PHY-MECH-0025': _mech_0025,
    'PHY-MECH-0028': _mech_0028,
    'PHY-MECH-0031': _mech_0031,
    'PHY-MECH-0033': _mech_0033,
    'PHY-MECH-0034': _mech_0034,
    'PHY-MECH-0035': _mech_0035,
    'PHY-MECH-0036': _mech_0036,
    'PHY-MECH-0039': _mech_0039,
    'PHY-MECH-0040': _mech_0040,
    'PHY-MECH-0041': _mech_0041,
    'PHY-MECH-0045': _mech_0045,
    'PHY-MECH-0046': _mech_0046,
    'PHY-EM-0001': _em_0001,
    'PHY-EM-0002': _em_0002,
    'PHY-EM-0003': _em_0003,
    'PHY-EM-0004': _em_0004,
    'PHY-EM-0007': _em_0007,
    'PHY-EM-0008': _em_0008,
    'PHY-EM-0009': _em_0009,
    'PHY-EM-0012': _em_0012,
    'PHY-EM-0015': _em_0015,
    'PHY-EM-0016': _em_0016,
    'PHY-EM-0018': _em_0018,
    'PHY-EM-0019': _em_0019,
    'PHY-EM-0024': _em_0024,
    'PHY-EM-0025': _em_0025,
    'PHY-EM-0026': _em_0026,
    'PHY-EM-0027': _em_0027,
    'PHY-EM-0028': _em_0028,
    'PHY-EM-0029': _em_0029,
    'PHY-EM-0032': _em_0032,
    'PHY-EM-0033': _em_0033,
    'PHY-EM-0035': _em_0035,
    'PHY-EM-0036': _em_0036,
    'PHY-EM-0037': _em_0037,
    'PHY-EM-0038': _em_0038,
    'PHY-EM-0039': _em_0039,
    'PHY-EM-0040': _em_0040,
    'PHY-EM-0044': _em_0044,
    'PHY-EM-0046': _em_0046,
    'PHY-EM-0047': _em_0047,
    'PHY-EM-0049': _em_0049,
    'PHY-EM-0050': _em_0050,
    'PHY-EM-0051': _em_0051,
    'PHY-SYN-0003': _syn_0003,
}

SUPPORTED_KIDS = tuple(sorted(RENDERERS.keys()))


def render_svg(kid):
    """按课号返回精准静态原理 SVG 字符串；非本模块负责课号返回 None。"""
    fn = RENDERERS.get(kid)
    if fn is None:
        return None
    return fn()


def generate_all(out_dir=None):
    """生成全部 58 张 MECH/EM/SYN 精准静态原理图至 assets/figures/physics/<KID>.svg。"""
    target_dir = Path(out_dir) if out_dir else OUT_DIR
    target_dir.mkdir(parents=True, exist_ok=True)
    count = 0
    for kid in SUPPORTED_KIDS:
        svg_text = render_svg(kid)
        if not svg_text:
            raise RuntimeError(f'{kid} 渲染返回空内容')
        ET.fromstring(svg_text)
        out_path = target_dir / f'{kid}.svg'
        out_path.write_text(svg_text, encoding='utf-8', newline='\n')
        count += 1
    print(f'[OK] 已生成 {count} 张 MECH/EM/SYN 精准静态 SVG → {target_dir}')
    return 0


def verify_all(out_dir=None):
    """校验 58 张目标 SVG 存在性、非空、XML 合法性与基础字体/画布规范。"""
    target_dir = Path(out_dir) if out_dir else OUT_DIR
    errors = []
    for kid in SUPPORTED_KIDS:
        p = target_dir / f'{kid}.svg'
        if not p.is_file():
            errors.append(f'{kid}: 文件缺失 ({p.name})')
            continue
        raw = p.read_text(encoding='utf-8')
        if len(raw) < 400:
            errors.append(f'{kid}: 文件过小 ({len(raw)} bytes)')
            continue
        try:
            root = ET.fromstring(raw)
        except ET.ParseError as exc:
            errors.append(f'{kid}: XML 解析失败: {exc}')
            continue
        if root.attrib.get('viewBox') != '0 0 680 380':
            errors.append(f'{kid}: viewBox 非 0 0 680 380')
        for el in root.iter():
            fs = el.attrib.get('font-size')
            if fs is not None and float(fs) < 12.0:
                errors.append(f'{kid}: 发现小于 12px 的字号 ({fs})')
                break
    if errors:
        print(f'[FAIL] 校验发现 {len(errors)} 处问题:')
        for e in errors[:20]:
            print('  -', e)
        return 1
    print(f'[PASS] 全部 {len(SUPPORTED_KIDS)} 张 MECH/EM/SYN 静态 SVG 校验通过（XML 合法、非空、字号 ≥12px）。')
    return 0


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser(description='生成并校验 MECH/EM/SYN 58 节物理课精准静态 SVG')
    ap.add_argument('--verify', action='store_true', help='仅校验已有 SVG')
    args = ap.parse_args()
    if args.verify:
        return verify_all()
    rc = generate_all()
    if rc != 0:
        return rc
    return verify_all()


if __name__ == '__main__':
    sys.exit(main())
