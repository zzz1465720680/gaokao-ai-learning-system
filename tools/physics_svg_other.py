#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tools/physics_svg_other.py — 热学(10) / 振动与波(7) / 光学(7) / 近代物理(7) / 物理实验(19)
共 50 节物理课的专属精准静态物理原理 SVG 图生成器。

暴露接口：
  - render_svg(kid) -> str | None
  - generate_all(out_dir=OUT_DIR) -> list[Path]
"""

import math
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / 'assets' / 'figures' / 'physics'

# 50 课目标清单（与物理 196 课全量方案一致）
TARGET_KIDS = (
    # THERM (10)
    'PHY-THERM-0001', 'PHY-THERM-0003', 'PHY-THERM-0004', 'PHY-THERM-0009', 'PHY-THERM-0010',
    'PHY-THERM-0011', 'PHY-THERM-0012', 'PHY-THERM-0014', 'PHY-THERM-0016', 'PHY-THERM-0017',
    # WAVE (7)
    'PHY-WAVE-0006', 'PHY-WAVE-0010', 'PHY-WAVE-0011', 'PHY-WAVE-0012', 'PHY-WAVE-0013',
    'PHY-WAVE-0014', 'PHY-WAVE-0015',
    # OPT (7)
    'PHY-OPT-0001', 'PHY-OPT-0004', 'PHY-OPT-0005', 'PHY-OPT-0006', 'PHY-OPT-0007',
    'PHY-OPT-0008', 'PHY-OPT-0009',
    # MOD (7)
    'PHY-MOD-0001', 'PHY-MOD-0004', 'PHY-MOD-0006', 'PHY-MOD-0009', 'PHY-MOD-0012',
    'PHY-MOD-0013', 'PHY-MOD-0016',
    # EXP (19)
    'PHY-EXP-0001', 'PHY-EXP-0002', 'PHY-EXP-0003', 'PHY-EXP-0004', 'PHY-EXP-0005',
    'PHY-EXP-0007', 'PHY-EXP-0008', 'PHY-EXP-0009', 'PHY-EXP-0010', 'PHY-EXP-0013',
    'PHY-EXP-0014', 'PHY-EXP-0015', 'PHY-EXP-0018', 'PHY-EXP-0020', 'PHY-EXP-0021',
    'PHY-EXP-0022', 'PHY-EXP-0023', 'PHY-EXP-0024', 'PHY-EXP-0025',
)

FONT_FAMILY = "'PingFang SC','Microsoft YaHei','Noto Sans SC',sans-serif"


# ---------------------------------------------------------------------------
# 基础 SVG 构造辅助函数
# ---------------------------------------------------------------------------

def _defs():
    return """  <defs>
    <marker id="arr-ink" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#1e293b"/>
    </marker>
    <marker id="arr-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#1d4ed8"/>
    </marker>
    <marker id="arr-teal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#0f766e"/>
    </marker>
    <marker id="arr-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626"/>
    </marker>
    <marker id="arr-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#15803d"/>
    </marker>
    <marker id="arr-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#b45309"/>
    </marker>
    <marker id="arr-purple" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#7c3aed"/>
    </marker>
    <marker id="arr-gray" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b"/>
    </marker>
  </defs>"""


def _wrap_svg(kid, title, subtitle, body):
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 380" width="680" height="380" font-family="{FONT_FAMILY}">
{_defs()}
  <rect x="0" y="0" width="680" height="380" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>
  <rect x="16" y="10" width="648" height="48" rx="8" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.2"/>
  <rect x="24" y="20" width="128" height="28" rx="6" fill="#1d4ed8"/>
  <text x="88" y="39" text-anchor="middle" font-size="12" fill="#ffffff" font-weight="bold">{escape(kid)}</text>
  <text x="164" y="31" font-size="15" fill="#0f172a" font-weight="bold">{escape(title)}</text>
  <text x="164" y="49" font-size="12" fill="#64748b">{escape(subtitle)}</text>
  <rect x="16" y="64" width="648" height="302" rx="10" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.2"/>
{body}
</svg>
"""


def _axes(ox, oy, w, h, xlabel, ylabel, color='#334155'):
    return (
        f'  <line x1="{ox}" y1="{oy}" x2="{ox + w}" y2="{oy}" stroke="{color}" stroke-width="2" marker-end="url(#arr-ink)"/>\n'
        f'  <line x1="{ox}" y1="{oy}" x2="{ox}" y2="{oy - h}" stroke="{color}" stroke-width="2" marker-end="url(#arr-ink)"/>\n'
        f'  <text x="{ox + w + 6}" y="{oy + 5}" font-size="12" fill="{color}" font-weight="bold">{escape(xlabel)}</text>\n'
        f'  <text x="{ox - 6}" y="{oy - h - 6}" text-anchor="end" font-size="12" fill="{color}" font-weight="bold">{escape(ylabel)}</text>'
    )


def _card(x, y, w, h, fill='#f8fafc', stroke='#cbd5e1', rx=8):
    return f'  <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="1.2"/>'


def _txt(x, y, s, size=12, color='#0f172a', anchor='start', bold=False):
    fw = ' font-weight="bold"' if bold else ''
    return f'  <text x="{x}" y="{y}" text-anchor="{anchor}" font-size="{size}" fill="{color}"{fw}>{escape(s)}</text>'


def _arrow(x1, y1, x2, y2, color='#1d4ed8', marker='arr-blue', width=2.2, dash=None):
    ds = f' stroke-dasharray="{dash}"' if dash else ''
    return f'  <line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" stroke-width="{width}"{ds} marker-end="url(#{marker})"/>'


def _poly(pts, color='#1d4ed8', width=2.5, dash=None, fill='none'):
    ds = f' stroke-dasharray="{dash}"' if dash else ''
    pstr = ' '.join(f'{x:.1f},{y:.1f}' for x, y in pts)
    return f'  <polyline points="{pstr}" fill="{fill}" stroke="{color}" stroke-width="{width}" stroke-linejoin="round"{ds}/>'


def _circuit_resistor(cx, cy, w=46, h=18, vertical=False, label='R', label_pos='top', color='#1e293b'):
    if vertical:
        return (
            f'  <rect x="{cx - h/2}" y="{cy - w/2}" width="{h}" height="{w}" fill="#fff" stroke="{color}" stroke-width="2"/>\n'
            + (_txt(cx + h/2 + 8, cy + 4, label, 12, color, 'start', True) if label else '')
        )
    dy = -h/2 - 6 if label_pos == 'top' else h/2 + 15
    return (
        f'  <rect x="{cx - w/2}" y="{cy - h/2}" width="{w}" height="{h}" fill="#fff" stroke="{color}" stroke-width="2"/>\n'
        + (_txt(cx, cy + dy, label, 12, color, 'middle', True) if label else '')
    )


def _circuit_meter(cx, cy, letter='A', color='#1d4ed8', r=15):
    return (
        f'  <circle cx="{cx}" cy="{cy}" r="{r}" fill="#eff6ff" stroke="{color}" stroke-width="2.2"/>\n'
        f'  <text x="{cx}" y="{cy + 4}" text-anchor="middle" font-size="13" fill="{color}" font-weight="bold">{escape(letter)}</text>'
    )


# ---------------------------------------------------------------------------
# 一、热学 THERM (10)
# ---------------------------------------------------------------------------

def _draw_therm_0001():
    # 凝聚态分子球/立方体估算 vs 气体分子平均间距立方体模型
    parts = [
        _card(30, 78, 300, 274, '#f8fafc', '#cbd5e1'),
        _txt(180, 100, '固体 / 液体：分子紧密排列', 14, '#1e3a8a', 'middle', True),
        # 球体模型
        '<circle cx="110" cy="162" r="32" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2.2"/>',
        '<line x1="78" y1="162" x2="142" y2="162" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="4,3"/>',
        '<circle cx="110" cy="162" r="2.5" fill="#dc2626"/>',
        _txt(110, 212, '球体模型 d ≈ ∛(6V₀/π)', 12, '#1d4ed8', 'middle', True),
        # 立方体紧排模型
        '<rect x="208" y="130" width="64" height="64" fill="#e0f2fe" stroke="#0369a1" stroke-width="2"/>',
        '<line x1="208" y1="130" x2="226" y2="116" stroke="#0369a1" stroke-width="1.6"/>',
        '<line x1="272" y1="130" x2="290" y2="116" stroke="#0369a1" stroke-width="1.6"/>',
        '<line x1="272" y1="194" x2="290" y2="180" stroke="#0369a1" stroke-width="1.6"/>',
        '<polyline points="226,116 290,116 290,180" fill="none" stroke="#0369a1" stroke-width="1.6"/>',
        _txt(249, 212, '立方体模型 d ≈ ∛V₀', 12, '#0369a1', 'middle', True),
        _card(46, 232, 268, 104, '#ffffff', '#bfdbfe'),
        _txt(60, 256, '单个分子体积：V₀ = Vₘₒₗ / Nₐ = M / (ρ Nₐ)', 12, '#0f172a', 'start', True),
        _txt(60, 280, '• 分子直径数量级：约 10⁻¹⁰ m', 12, '#334155'),
        _txt(60, 304, '• 凝聚态分子紧挨，V₀ 即分子本身大小', 12, '#15803d'),
        _txt(60, 325, '• 球体与立方体模型结果同数量级', 12, '#475569'),

        _card(350, 78, 300, 274, '#fffbeb', '#fcd34d'),
        _txt(500, 100, '气体：V₀ 是“平均活动空间”', 14, '#b45309', 'middle', True),
        '<rect x="440" y="126" width="96" height="84" fill="#fef3c7" fill-opacity="0.55" stroke="#d97706" stroke-width="2" stroke-dasharray="5,3"/>',
        '<line x1="440" y1="126" x2="462" y2="112" stroke="#d97706" stroke-width="1.5" stroke-dasharray="4,3"/>',
        '<line x1="536" y1="126" x2="558" y2="112" stroke="#d97706" stroke-width="1.5" stroke-dasharray="4,3"/>',
        '<line x1="536" y1="210" x2="558" y2="196" stroke="#d97706" stroke-width="1.5" stroke-dasharray="4,3"/>',
        '<polyline points="462,112 558,112 558,196" fill="none" stroke="#d97706" stroke-width="1.5" stroke-dasharray="4,3"/>',
        '<circle cx="495" cy="164" r="5" fill="#dc2626"/>',
        _txt(505, 168, '分子极小', 12, '#dc2626', 'start', True),
        '<line x1="440" y1="222" x2="536" y2="222" stroke="#b45309" stroke-width="1.8" marker-start="url(#arr-amber)" marker-end="url(#arr-amber)"/>',
        _txt(488, 238, '分子平均间距 L ≈ ∛(Vₘₒₗ / Nₐ)', 12, '#b45309', 'middle', True),
        _card(366, 250, 268, 86, '#ffffff', '#fde68a'),
        _txt(380, 274, '• 标况气体 L ≈ 3.3×10⁻⁹ m（约 10 倍直径）', 12, '#0f172a'),
        _txt(380, 298, '• 不可用 ∛(Vₘₒₗ/Nₐ) 当作气体分子直径！', 12, '#dc2626', 'start', True),
        _txt(380, 322, '• 估算气体分子数：n = V/Vₘₒₗ，N = n·Nₐ', 12, '#334155'),
    ]
    return _wrap_svg('PHY-THERM-0001', '凝聚态分子直径与气体分子间距模型对比', 'V₀ = Vₘₒₗ / Nₐ 在两态中的物理意义不同', '\n'.join(parts))


def _draw_therm_0003():
    # 上图 F-r 曲线（斥力/引力/合力），下图对齐 Ep-r 曲线
    # 横轴 x: 75..435, r0 对应 x=185
    pts_rep = [(95 + i*8, 175 - 105 * math.exp(-i*0.18)) for i in range(36)]
    pts_att = [(95 + i*8, 175 + 75 * math.exp(-i*0.10)) for i in range(36)]
    pts_net = [(pts_rep[i][0], 175 - (105*math.exp(-i*0.18) - 75*math.exp(-i*0.10))*1.05) for i in range(36)]
    # 校准 r0 零点在 i~5..6 -> x ≈ 140? Let's compute analytic smooth curve:
    pts_rep, pts_att, pts_net, pts_ep = [], [], [], []
    # r in [0.75, 2.8], r0 = 1.0 -> map r to x: x = 80 + (r - 0.65)*160 => r=1.0 at x=136
    for k in range(85):
        r = 0.78 + k * 0.022
        x = 65 + (r - 0.65) * 165
        if x > 430:
            break
        f_rep = 42.0 / (r ** 5)
        f_att = 42.0 / (r ** 3)
        f_net = f_rep - f_att
        ep = (0.5 / (r ** 4) - 1.0 / (r ** 2)) * 110.0  # min at r=1.0 -> -55
        pts_rep.append((x, max(82, 165 - f_rep)))
        pts_att.append((x, min(220, 165 + f_att)))
        y_net = max(80, min(215, 165 - f_net))
        pts_net.append((x, y_net))
        y_ep = max(238, min(352, 290 + ep))
        pts_ep.append((x, y_ep))
    x_r0 = 65 + (1.0 - 0.65) * 165  # 122.75
    x_rm = 65 + (1.29 - 0.65) * 165

    parts = [
        # 上图 F-r
        _axes(65, 165, 375, 86, 'r', 'F'),
        f'  <line x1="65" y1="165" x2="65" y2="215" stroke="#334155" stroke-width="2"/>',
        _txt(55, 92, 'F斥(+)', 12, '#1d4ed8', 'end', True),
        _txt(55, 212, 'F引(-)', 12, '#15803d', 'end', True),
        _poly(pts_rep, '#1d4ed8', 1.8, '5,4'),
        _poly(pts_att, '#15803d', 1.8, '5,4'),
        _poly(pts_net, '#dc2626', 2.8),
        f'  <line x1="{x_r0:.1f}" y1="88" x2="{x_r0:.1f}" y2="352" stroke="#b45309" stroke-width="1.6" stroke-dasharray="5,4"/>',
        f'  <circle cx="{x_r0:.1f}" cy="165" r="4.5" fill="#dc2626"/>',
        _txt(x_r0 + 5, 157, 'r₀ (F=0)', 12, '#b45309', 'start', True),
        _txt(330, 148, '合力 F = F斥 + F引', 12, '#dc2626', 'start', True),

        # 下图 Ep-r
        _axes(65, 290, 375, 52, 'r', 'Ep'),
        f'  <line x1="65" y1="290" x2="65" y2="354" stroke="#334155" stroke-width="2"/>',
        _poly(pts_ep, '#7c3aed', 2.8),
        f'  <circle cx="{x_r0:.1f}" cy="345" r="4.5" fill="#7c3aed"/>',
        _txt(x_r0 + 8, 348, 'r = r₀ 处分子势能 Eₚ 最小（负值）', 12, '#7c3aed', 'start', True),
        _txt(335, 278, 'r→∞，Ep→0', 12, '#475569'),

        # 右侧判据框
        _card(458, 80, 192, 272, '#f8fafc', '#cbd5e1'),
        _txt(554, 105, 'F-r 与 Eₚ-r 极值对照', 13, '#0f172a', 'middle', True),
        _txt(470, 134, '1. r 增大时斥力引力的变化：', 12, '#1e3a8a', 'start', True),
        _txt(470, 155, '   F斥、F引 都减小，斥力减得更快', 12, '#334155'),
        _txt(470, 184, '2. r < r₀（合力表现为斥力）：', 12, '#dc2626', 'start', True),
        _txt(470, 205, '   压缩 r↓，克服斥力做功，Eₚ↑', 12, '#334155'),
        _txt(470, 234, '3. r > r₀（合力表现为引力）：', 12, '#15803d', 'start', True),
        _txt(470, 255, '   拉伸 r↑，克服引力做功，Eₚ↑', 12, '#334155'),
        _txt(470, 286, '4. 平衡点 r = r₀：', 12, '#7c3aed', 'start', True),
        _txt(470, 307, '   F合 = 0，分子势能 Eₚ 取极小值', 12, '#334155'),
        _txt(470, 336, '口诀：向 r₀ 靠近做正功，Eₚ↓', 12, '#b45309', 'start', True),
    ]
    return _wrap_svg('PHY-THERM-0003', '分子力 F-r 曲线与分子势能 Eₚ-r 对齐关系', '以平衡间距 r₀ 为分界点对齐判读做功与势能极小值', '\n'.join(parts))


def _draw_therm_0004():
    # 麦克斯韦分子速率分布曲线：T1(低温) vs T2(高温)
    pts_t1, pts_t2 = [], []
    # Maxwell-Boltzmann speed dist shape: c * v^2 * exp(-v^2 / a^2)
    for i in range(85):
        v = i * 0.045
        x = 70 + i * 4.1
        f1 = 285 * (v ** 2) * math.exp(-(v ** 2) / 1.1)
        f2 = 125 * (v ** 2) * math.exp(-(v ** 2) / 2.2)
        pts_t1.append((x, 315 - f1))
        pts_t2.append((x, 315 - f2))

    # Shading under T2 tail
    tail_pts = [(275, 315)] + [p for p in pts_t2 if p[0] >= 275] + [(pts_t2[-1][0], 315)]
    poly_tail = ' '.join(f'{x:.1f},{y:.1f}' for x, y in tail_pts)

    parts = [
        f'  <polygon points="{poly_tail}" fill="#fecaca" fill-opacity="0.5"/>',
        _axes(70, 315, 375, 225, '分子速率 v', '各速率区间分子数占总数的百分比'),
        _poly(pts_t1, '#1d4ed8', 2.8),
        _poly(pts_t2, '#dc2626', 2.8),
        '<circle cx="164" cy="199" r="4" fill="#1d4ed8"/>',
        '<circle cx="205" cy="215" r="4" fill="#dc2626"/>',
        _txt(164, 152, 'T₁ (低温)', 13, '#1d4ed8', 'middle', True),
        _txt(164, 170, '峰高且偏左', 12, '#1d4ed8', 'middle'),
        _txt(260, 198, 'T₂ > T₁ (高温)', 13, '#dc2626', 'start', True),
        _txt(260, 216, '峰矮且右移', 12, '#dc2626', 'start'),
        _txt(332, 298, '高速区比例↑', 12, '#991b1b', 'middle', True),

        _card(460, 82, 190, 268, '#f8fafc', '#cbd5e1'),
        _txt(555, 108, '分布图像三条核心结论', 13, '#0f172a', 'middle', True),
        _txt(472, 138, '1. 统计规律：', 12, '#1d4ed8', 'start', True),
        _txt(472, 158, '   呈“中间多、两头少”分布', 12, '#334155'),
        _txt(472, 188, '2. 面积不变：', 12, '#0f766e', 'start', True),
        _txt(472, 208, '   两条曲线与横轴围成总面积', 12, '#334155'),
        _txt(472, 226, '   均等于 100%（概率归一）', 12, '#334155'),
        _txt(472, 256, '3. 温度本质：', 12, '#dc2626', 'start', True),
        _txt(472, 276, '   温度越高，平均动能越大，', 12, '#334155'),
        _txt(472, 294, '   曲线峰值变矮且向右移，', 12, '#334155'),
        _txt(472, 312, '   不是所有分子速率都增大！', 12, '#b45309', 'start', True),
    ]
    return _wrap_svg('PHY-THERM-0004', '不同温度下气体分子速率分布曲线', '温度升高使分布曲线峰矮右移，曲线下面积恒为 100%', '\n'.join(parts))


def _draw_therm_0009():
    # 查理定律：等容容器 + p-T / p-t 图
    parts = [
        _card(28, 80, 235, 270, '#f8fafc', '#cbd5e1'),
        _txt(145, 104, '等容密闭气缸（V 恒定）', 13, '#1e3a8a', 'middle', True),
        # 刚性容器
        '<rect x="75" y="135" width="120" height="110" rx="6" fill="#eff6ff" stroke="#334155" stroke-width="3.5"/>',
        '<circle cx="110" cy="175" r="4" fill="#1d4ed8"/><circle cx="145" cy="160" r="4" fill="#1d4ed8"/>',
        '<circle cx="165" cy="205" r="4" fill="#dc2626"/><circle cx="125" cy="220" r="4" fill="#dc2626"/>',
        _arrow(145, 160, 175, 148, '#dc2626', 'arr-red', 1.8),
        _arrow(125, 220, 95, 208, '#dc2626', 'arr-red', 1.8),
        # 压力表
        '<line x1="135" y1="135" x2="135" y2="118" stroke="#334155" stroke-width="2.5"/>',
        '<circle cx="135" cy="112" r="10" fill="#fff" stroke="#dc2626" stroke-width="2"/>',
        _txt(135, 116, 'p', 12, '#dc2626', 'middle', True),
        # 加热火焰示意
        _txt(135, 272, '加热 T↑ → 分子平均动能↑', 12, '#dc2626', 'middle', True),
        _txt(135, 294, '撞击器壁更剧烈（数密度不变）', 12, '#334155', 'middle'),
        _txt(135, 316, '⇒ p / T = 常量，Δp / ΔT = p₁ / T₁', 12, '#1d4ed8', 'middle', True),

        # 右侧 p-T 图与 p-t 图
        _axes(330, 310, 290, 200, 'T (K) / t (°C)', 'p'),
        # 原点 T=0 K 在 x=410
        '<line x1="410" y1="310" x2="410" y2="112" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4,3"/>',
        _txt(410, 326, '0 K (-273.15°C)', 12, '#475569', 'middle', True),
        _txt(535, 326, '273 K (0°C)', 12, '#475569', 'middle'),
        # 两条等容线：从 (410, 310) 发出
        '<line x1="410" y1="310" x2="465" y2="255" stroke="#1d4ed8" stroke-width="2" stroke-dasharray="5,4"/>',
        '<line x1="465" y1="255" x2="600" y2="120" stroke="#1d4ed8" stroke-width="2.8"/>',
        '<line x1="410" y1="310" x2="475" y2="274" stroke="#15803d" stroke-width="2" stroke-dasharray="5,4"/>',
        '<line x1="475" y1="274" x2="615" y2="196" stroke="#15803d" stroke-width="2.8"/>',
        _txt(585, 114, '等容线 V₁', 12, '#1d4ed8', 'end', True),
        _txt(612, 186, '等容线 V₂', 12, '#15803d', 'end', True),
        _txt(525, 148, '斜率 k = p/T ∝ 1/V', 12, '#b45309', 'start', True),
        _txt(525, 168, '故 V₁ < V₂', 12, '#b45309', 'start', True),
    ]
    return _wrap_svg('PHY-THERM-0009', '查理定律：等容加热与 p-T 过绝对零度直线', '一定质量气体体积不变时，压强 p 与热力学温度 T 成正比', '\n'.join(parts))


def _draw_therm_0010():
    # 盖-吕萨克定律：自由活塞等压膨胀 + V-T 直线
    parts = [
        _card(28, 80, 245, 270, '#f8fafc', '#cbd5e1'),
        _txt(150, 104, '光滑自由活塞（p 恒定）', 13, '#1e3a8a', 'middle', True),
        # 气缸筒
        '<polyline points="75,130 75,270 145,270 145,130" fill="none" stroke="#334155" stroke-width="3"/>',
        '<rect x="77" y="210" width="66" height="58" fill="#dbeafe" fill-opacity="0.7"/>',
        '<rect x="77" y="196" width="66" height="14" fill="#94a3b8" stroke="#334155" stroke-width="1.8"/>',
        _txt(110, 245, '初态 V₁, T₁', 12, '#1e3a8a', 'middle', True),
        _arrow(110, 195, 110, 158, '#dc2626', 'arr-red', 2.2),
        _txt(110, 148, '上移膨胀', 12, '#dc2626', 'middle', True),
        '<rect x="172" y="130" width="84" height="140" fill="#fef3c7" fill-opacity="0.4" stroke="#d97706" stroke-width="1.5" stroke-dasharray="4,3"/>',
        '<rect x="174" y="156" width="80" height="14" fill="#94a3b8" stroke="#334155" stroke-width="1.8"/>',
        _txt(214, 226, '末态 V₂, T₂', 12, '#b45309', 'middle', True),
        _txt(150, 298, '活塞平衡：p = p₀ + Mg/S 恒定', 12, '#334155', 'middle', True),
        _txt(150, 322, 'V₁ / T₁ = V₂ / T₂，ΔV / ΔT = V₁ / T₁', 12, '#1d4ed8', 'middle', True),

        # 右侧 V-T 图
        _axes(330, 310, 290, 200, 'T (K)', 'V'),
        '<line x1="330" y1="310" x2="395" y2="262" stroke="#1d4ed8" stroke-width="2" stroke-dasharray="5,4"/>',
        '<line x1="395" y1="262" x2="590" y2="118" stroke="#1d4ed8" stroke-width="2.8"/>',
        '<line x1="330" y1="310" x2="405" y2="275" stroke="#15803d" stroke-width="2" stroke-dasharray="5,4"/>',
        '<line x1="405" y1="275" x2="610" y2="180" stroke="#15803d" stroke-width="2.8"/>',
        _txt(330, 326, '0 K', 12, '#475569', 'middle', True),
        _txt(590, 112, '等压线 p₁', 12, '#1d4ed8', 'end', True),
        _txt(610, 174, '等压线 p₂', 12, '#15803d', 'end', True),
        _txt(445, 148, '斜率 k = V/T ∝ 1/p', 12, '#b45309', 'start', True),
        _txt(445, 168, '斜率越大压强越小：p₁ < p₂', 12, '#b45309', 'start', True),
        _txt(445, 290, '升温时靠分子间距增大维持压强不变', 12, '#475569'),
    ]
    return _wrap_svg('PHY-THERM-0010', '盖-吕萨克定律：等压自由活塞与 V-T 直线', '一定质量气体压强不变时，体积 V 与热力学温度 T 成正比', '\n'.join(parts))


def _draw_therm_0011():
    # 三联图：p-V 等温线比 T；V-T 原点割线斜率比 p；p-T 原点割线斜率比 V
    parts = [
        # 图1: p-V
        _card(26, 78, 198, 274, '#f8fafc', '#cbd5e1'),
        _txt(125, 100, '① p-V 图比温度', 13, '#1e3a8a', 'middle', True),
        _axes(48, 255, 155, 125, 'V', 'p'),
        '<path d="M 65 140 Q 95 215 190 238" fill="none" stroke="#1d4ed8" stroke-width="2.4"/>',
        '<path d="M 85 128 Q 125 198 198 218" fill="none" stroke="#dc2626" stroke-width="2.4"/>',
        _txt(165, 185, 'T₂ > T₁', 12, '#dc2626', 'middle', True),
        _txt(125, 286, 'pV = nRT ∝ T', 12, '#0f172a', 'middle', True),
        _txt(125, 308, '越远离原点的等温线', 12, '#334155', 'middle'),
        _txt(125, 326, '对应温度 T 越高', 12, '#dc2626', 'middle', True),

        # 图2: V-T
        _card(241, 78, 198, 274, '#f8fafc', '#cbd5e1'),
        _txt(340, 100, '② V-T 图连原点割线', 13, '#0f766e', 'middle', True),
        _axes(263, 255, 155, 125, 'T', 'V'),
        '<line x1="263" y1="255" x2="388" y2="145" stroke="#1d4ed8" stroke-width="2" stroke-dasharray="4,3"/>',
        '<line x1="263" y1="255" x2="405" y2="205" stroke="#dc2626" stroke-width="2" stroke-dasharray="4,3"/>',
        '<circle cx="348" cy="180" r="4.5" fill="#1d4ed8"/>',
        '<circle cx="372" cy="216" r="4.5" fill="#dc2626"/>',
        _txt(354, 174, 'A', 12, '#1d4ed8', 'start', True),
        _txt(378, 212, 'B', 12, '#dc2626', 'start', True),
        _txt(340, 286, '斜率 k = V/T = C/p', 12, '#0f172a', 'middle', True),
        _txt(340, 308, 'k_OA > k_OB', 12, '#334155', 'middle'),
        _txt(340, 326, '⇒ p_A < p_B', 12, '#0f766e', 'middle', True),

        # 图3: p-T
        _card(456, 78, 198, 274, '#f8fafc', '#cbd5e1'),
        _txt(555, 100, '③ p-T 图连原点割线', 13, '#b45309', 'middle', True),
        _axes(478, 255, 155, 125, 'T', 'p'),
        '<line x1="478" y1="255" x2="600" y2="142" stroke="#1d4ed8" stroke-width="2" stroke-dasharray="4,3"/>',
        '<line x1="478" y1="255" x2="620" y2="205" stroke="#dc2626" stroke-width="2" stroke-dasharray="4,3"/>',
        '<circle cx="562" cy="177" r="4.5" fill="#1d4ed8"/>',
        '<circle cx="585" cy="217" r="4.5" fill="#dc2626"/>',
        _txt(568, 171, 'A', 12, '#1d4ed8', 'start', True),
        _txt(591, 212, 'B', 12, '#dc2626', 'start', True),
        _txt(555, 286, '斜率 k = p/T = C/V', 12, '#0f172a', 'middle', True),
        _txt(555, 308, 'k_OA > k_OB', 12, '#334155', 'middle'),
        _txt(555, 326, '⇒ V_A < V_B', 12, '#b45309', 'middle', True),
    ]
    return _wrap_svg('PHY-THERM-0011', '气体状态三图判读：双曲线面积与原点割线斜率', '横纵轴必用热力学温度 T(K)，连绝对零度原点比斜率', '\n'.join(parts))


def _draw_therm_0012():
    # 液柱等高面压差法 + 活塞受力隔离平衡图
    parts = [
        _card(28, 78, 300, 274, '#f8fafc', '#cbd5e1'),
        _txt(178, 102, '方法一：液柱“等高面压强相等”', 13, '#1e3a8a', 'middle', True),
        # U形管
        '<path d="M 92 128 L 92 262 A 42 42 0 0 0 176 262 L 176 128" fill="none" stroke="#334155" stroke-width="22" stroke-linecap="butt"/>',
        '<path d="M 92 128 L 92 262 A 42 42 0 0 0 176 262 L 176 128" fill="none" stroke="#ffffff" stroke-width="17"/>',
        # 水银柱（左高右低或左封闭右高）
        '<path d="M 92 178 L 92 262 A 42 42 0 0 0 176 262 L 176 220" fill="none" stroke="#94a3b8" stroke-width="17"/>',
        # 封闭气体端顶部封口
        '<line x1="81" y1="128" x2="103" y2="128" stroke="#334155" stroke-width="3"/>',
        _txt(92, 155, 'p气', 12, '#1d4ed8', 'middle', True),
        _txt(176, 150, 'p₀(开口)', 12, '#0f766e', 'middle', True),
        # 等高面虚线
        '<line x1="65" y1="220" x2="215" y2="220" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="5,3"/>',
        _txt(222, 224, 'A-A\' 等高面', 12, '#dc2626', 'start', True),
        '<line x1="122" y1="178" x2="122" y2="220" stroke="#1d4ed8" stroke-width="1.8" marker-start="url(#arr-blue)" marker-end="url(#arr-blue)"/>',
        _txt(130, 202, 'h', 12, '#1d4ed8', 'start', True),
        _txt(178, 316, '同种连续静止液体等高面：p气 + ρgh = p₀', 12, '#0f172a', 'middle', True),
        _txt(178, 338, '（水银柱单位 cmHg 可直接加减）', 12, '#475569', 'middle'),

        _card(352, 78, 300, 274, '#f8fafc', '#cbd5e1'),
        _txt(502, 102, '方法二：活塞受力隔离三步法', 13, '#b45309', 'middle', True),
        # 隔离活塞矩形
        '<rect x="442" y="182" width="110" height="26" rx="3" fill="#cbd5e1" stroke="#334155" stroke-width="2"/>',
        _txt(497, 199, '活塞 (m, S)', 12, '#0f172a', 'middle', True),
        _arrow(475, 134, 475, 180, '#0f766e', 'arr-teal', 2.4),
        _txt(468, 146, 'p₀S', 12, '#0f766e', 'end', True),
        _arrow(525, 198, 525, 252, '#dc2626', 'arr-red', 2.4),
        _txt(533, 245, 'mg', 12, '#dc2626', 'start', True),
        _arrow(497, 256, 497, 210, '#1d4ed8', 'arr-blue', 2.6),
        _txt(488, 248, 'p气 S', 12, '#1d4ed8', 'end', True),
        _card(368, 266, 268, 72, '#ffffff', '#fde68a'),
        _txt(380, 288, '① 列力平衡：p气 S = p₀ S + mg', 12, '#0f172a', 'start', True),
        _txt(380, 310, '② 同除以面积 S：p气 = p₀ + mg/S', 12, '#1d4ed8', 'start', True),
        _txt(380, 330, '③ 切忌漏乘面积 S 或混淆倾斜角 sinθ！', 12, '#dc2626'),
    ]
    return _wrap_svg('PHY-THERM-0012', '液柱等高面压差法与气缸活塞受力平衡', '先选研究对象按“力”列式，再同除以面积 S 求压强', '\n'.join(parts))


def _draw_therm_0014():
    # p-V 闭合循环顺时针净功与有向面积图
    parts = [
        _axes(75, 315, 345, 215, 'V', 'p'),
        # 闭合循环填充（净功阴影）
        '<path d="M 140 165 Q 245 125 360 195 Q 245 275 140 245 Z" fill="#bfdbfe" fill-opacity="0.55" stroke="none"/>',
        # 上分支 A->B->C (膨胀做功)
        '<path d="M 140 165 Q 245 125 360 195" fill="none" stroke="#dc2626" stroke-width="2.8"/>',
        # 右侧 C->D
        '<line x1="360" y1="195" x2="360" y2="235" stroke="#1e293b" stroke-width="2.5"/>',
        # 下分支 D->A (压缩)
        '<path d="M 360 235 Q 245 280 140 245" fill="none" stroke="#1d4ed8" stroke-width="2.8"/>',
        '<line x1="140" y1="245" x2="140" y2="165" stroke="#1e293b" stroke-width="2.5"/>',
        # 顺时针方向箭头
        _arrow(235, 141, 255, 141, '#dc2626', 'arr-red', 2.4),
        _arrow(265, 259, 245, 259, '#1d4ed8', 'arr-blue', 2.4),
        _arrow(140, 215, 140, 195, '#1e293b', 'arr-ink', 2.2),
        _arrow(360, 205, 360, 222, '#1e293b', 'arr-ink', 2.2),
        # 状态点
        '<circle cx="140" cy="165" r="4.5" fill="#0f172a"/>', _txt(130, 160, 'A', 12, '#0f172a', 'end', True),
        '<circle cx="360" cy="195" r="4.5" fill="#0f172a"/>', _txt(370, 195, 'B', 12, '#0f172a', 'start', True),
        '<circle cx="360" cy="235" r="4.5" fill="#0f172a"/>', _txt(370, 240, 'C', 12, '#0f172a', 'start', True),
        '<circle cx="140" cy="245" r="4.5" fill="#0f172a"/>', _txt(130, 250, 'D', 12, '#0f172a', 'end', True),
        _txt(250, 206, '顺时针闭合面积', 13, '#1e3a8a', 'middle', True),
        _txt(250, 224, '= 气体对外净做功 |W净|', 12, '#1e3a8a', 'middle', True),

        _card(442, 82, 208, 266, '#f8fafc', '#cbd5e1'),
        _txt(546, 108, '循环过程与热力学第一定律', 13, '#0f172a', 'middle', True),
        _txt(454, 138, '1. 有向面积定体积功：', 12, '#dc2626', 'start', True),
        _txt(454, 158, '   • 膨胀 V↑：气体对外做功', 12, '#334155'),
        _txt(454, 178, '   • 压缩 V↓：外界对气体做功', 12, '#334155'),
        _txt(454, 208, '2. 回到原状态 A（循环）：', 12, '#1d4ed8', 'start', True),
        _txt(454, 228, '   • 内能变化 ΔU = 0', 12, '#0f766e', 'start', True),
        _txt(454, 248, '   • 顺时针：对外净做功 ⇒ 净吸热', 12, '#334155'),
        _txt(454, 268, '   • 逆时针：外界净做功 ⇒ 净放热', 12, '#334155'),
        _txt(454, 300, '3. 效率 η = W有用 / Q吸', 12, '#b45309', 'start', True),
        _txt(454, 322, '   （分母只算吸热段总热量）', 12, '#475569'),
    ]
    return _wrap_svg('PHY-THERM-0014', 'p-V 闭合循环过程的有向面积与净功', '回到初态内能不变 (ΔU=0)，闭合面积直接给出净功', '\n'.join(parts))


def _draw_therm_0016():
    # 晶体固定熔点水平平台 vs 非晶体渐软升温曲线
    parts = [
        _axes(70, 315, 345, 215, '加热时间 t', '温度 T'),
        # 晶体折线
        _poly([(70, 290), (165, 195), (275, 195), (385, 105)], '#1d4ed8', 3.0),
        '<line x1="70" y1="195" x2="165" y2="195" stroke="#1d4ed8" stroke-width="1.5" stroke-dasharray="4,3"/>',
        _txt(62, 199, 'T熔', 12, '#1d4ed8', 'end', True),
        _txt(220, 185, '晶体熔化平台 (T 不变)', 12, '#1d4ed8', 'middle', True),
        _txt(115, 228, '固态', 12, '#1e3a8a', 'middle'),
        _txt(335, 130, '液态', 12, '#1e3a8a', 'middle'),
        # 非晶体曲线
        '<path d="M 70 302 Q 210 265 390 150" fill="none" stroke="#d97706" stroke-width="2.8" stroke-dasharray="7,4"/>',
        _txt(315, 232, '非晶体（渐软升温，无熔点）', 12, '#b45309', 'middle', True),

        _card(436, 82, 214, 266, '#f8fafc', '#cbd5e1'),
        _txt(543, 108, '晶体与非晶体微观对照', 13, '#0f172a', 'middle', True),
        _txt(448, 138, '• 熔化平台能量账本：', 12, '#1d4ed8', 'start', True),
        _txt(448, 158, '  吸热 Q>0，温度 T 不变', 12, '#334155'),
        _txt(448, 178, '  ⇒ 分子平均动能不变，', 12, '#334155'),
        _txt(448, 196, '     分子势能增大，内能↑', 12, '#0f766e', 'start', True),
        _txt(448, 226, '• 各向异性判别：', 12, '#b45309', 'start', True),
        _txt(448, 246, '  单晶体：规则排列，各向异性', 12, '#334155'),
        _txt(448, 266, '  多晶体：晶粒杂乱，各向同性', 12, '#334155'),
        _txt(448, 286, '  非晶体：无固定熔点、各向同性', 12, '#334155'),
        _txt(448, 320, '提示：液晶兼具流动性与各向异性', 12, '#475569'),
    ]
    return _wrap_svg('PHY-THERM-0016', '晶体固定熔点平台与非晶体渐软升温对比', '晶体熔化时温度恒定，吸收的热量全部转化为分子势能', '\n'.join(parts))


def _draw_therm_0017():
    # 浸润凹液面上升 vs 不浸润凸液面下降毛细对比
    parts = [
        _card(28, 80, 300, 270, '#f8fafc', '#cbd5e1'),
        _txt(178, 104, '浸润现象（如水与洁净玻璃）', 13, '#1d4ed8', 'middle', True),
        # 盛水容器
        '<rect x="70" y="215" width="216" height="90" fill="#dbeafe" stroke="#334155" stroke-width="2"/>',
        '<rect x="70" y="190" width="216" height="25" fill="none" stroke="#334155" stroke-width="2"/>',
        # 毛细管（内凹上升）
        '<rect x="166" y="124" width="24" height="150" fill="#ffffff" stroke="#334155" stroke-width="2"/>',
        '<path d="M 166 150 Q 178 164 190 150 L 190 274 L 166 274 Z" fill="#93c5fd"/>',
        '<path d="M 166 150 Q 178 164 190 150" fill="none" stroke="#1d4ed8" stroke-width="2.5"/>',
        '<line x1="70" y1="215" x2="286" y2="215" stroke="#1d4ed8" stroke-width="1.5" stroke-dasharray="4,3"/>',
        _arrow(204, 215, 204, 155, '#dc2626', 'arr-red', 2.0),
        _txt(212, 188, '上升 h', 12, '#dc2626', 'start', True),
        _txt(178, 326, '凹弯月面：附着层受管壁引力更强', 12, '#1e3a8a', 'middle', True),
        _txt(178, 344, '管径 r 越小，液柱上升 h 越高', 12, '#334155', 'middle'),

        _card(352, 80, 300, 270, '#f8fafc', '#cbd5e1'),
        _txt(502, 104, '不浸润现象（如水银与玻璃）', 13, '#b45309', 'middle', True),
        '<rect x="394" y="215" width="216" height="90" fill="#cbd5e1" stroke="#334155" stroke-width="2"/>',
        '<rect x="394" y="190" width="216" height="25" fill="none" stroke="#334155" stroke-width="2"/>',
        '<rect x="490" y="134" width="24" height="146" fill="#ffffff" stroke="#334155" stroke-width="2"/>',
        '<path d="M 490 250 Q 502 238 514 250 L 514 280 L 490 280 Z" fill="#94a3b8"/>',
        '<path d="M 490 250 Q 502 238 514 250" fill="none" stroke="#334155" stroke-width="2.5"/>',
        '<line x1="394" y1="215" x2="610" y2="215" stroke="#475569" stroke-width="1.5" stroke-dasharray="4,3"/>',
        _arrow(528, 215, 528, 246, '#dc2626', 'arr-red', 2.0),
        _txt(536, 236, '下降 h', 12, '#dc2626', 'start', True),
        _txt(502, 326, '凸弯月面：内聚力大于管壁附着力', 12, '#b45309', 'middle', True),
        _txt(502, 344, '表面张力总使液面有收缩到最小趋势', 12, '#334155', 'middle'),
    ]
    return _wrap_svg('PHY-THERM-0017', '表面张力、浸润与毛细现象对比', '毛细管内液面升降取决于液体对管壁是否浸润', '\n'.join(parts))


# ---------------------------------------------------------------------------
# 二、机械振动与机械波 WAVE (7)
# ---------------------------------------------------------------------------

def _draw_wave_0006():
    # 共振曲线：不同阻尼对比，f驱 = f0 峰顶
    pts_hi, pts_mid, pts_lo = [], [], []
    # Lorentzian-like resonance around u=1.0 -> x = 80 + u*170 => f0 at x=250
    for i in range(95):
        u = 0.1 + i * 0.02
        x = 70 + u * 165
        if x > 425:
            break
        a_hi = 195 / math.sqrt((1 - u*u)**2 + (0.20*u)**2) * 0.20
        a_mid = 195 / math.sqrt((1 - u*u)**2 + (0.36*u)**2) * 0.20
        a_lo = 195 / math.sqrt((1 - u*u)**2 + (0.60*u)**2) * 0.20
        pts_hi.append((x, 315 - min(208, a_hi)))
        pts_mid.append((x, 315 - min(208, a_mid)))
        pts_lo.append((x, 315 - min(208, a_lo)))
    x_f0 = 70 + 1.0 * 165  # 235

    parts = [
        _axes(70, 315, 365, 225, '驱动力频率 f驱', '稳定振幅 A'),
        f'  <line x1="{x_f0}" y1="100" x2="{x_f0}" y2="315" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="5,4"/>',
        _txt(x_f0, 333, 'f₀ (系统固有频率)', 12, '#dc2626', 'middle', True),
        _poly(pts_hi, '#dc2626', 2.8),
        _poly(pts_mid, '#1d4ed8', 2.4),
        _poly(pts_lo, '#15803d', 2.2, '6,4'),
        _txt(275, 125, '小阻尼（共振峰高而尖）', 12, '#dc2626', 'start', True),
        _txt(285, 205, '中阻尼', 12, '#1d4ed8', 'start', True),
        _txt(295, 256, '大阻尼（峰平缓）', 12, '#15803d', 'start', True),

        _card(452, 82, 198, 266, '#f8fafc', '#cbd5e1'),
        _txt(551, 108, '受迫振动与共振判据', 13, '#0f172a', 'middle', True),
        _txt(464, 138, '1. 稳定频率规律：', 12, '#1d4ed8', 'start', True),
        _txt(464, 158, '   f稳定 = f驱，与固有频率 f₀ 无关', 12, '#334155'),
        _txt(464, 188, '2. 共振条件：', 12, '#dc2626', 'start', True),
        _txt(464, 208, '   f驱 = f₀（或 T驱 = T₀）时', 12, '#334155'),
        _txt(464, 228, '   驱动力始终向速度方向做正功，', 12, '#334155'),
        _txt(464, 248, '   振幅 A 达到极大值', 12, '#dc2626', 'start', True),
        _txt(464, 278, '3. 工程调控：', 12, '#15803d', 'start', True),
        _txt(464, 298, '   防共振需使 f驱 远离 f₀（如齐步', 12, '#334155'),
        _txt(464, 318, '   过桥改便步、机器减振）', 12, '#334155'),
    ]
    return _wrap_svg('PHY-WAVE-0006', '受迫振动共振曲线与阻尼影响对比', '稳定频率等于驱动力频率 f驱；f驱 = f₀ 时出现共振峰值', '\n'.join(parts))


def _draw_wave_0010():
    # 波的双向平移（右移 vs 左移）周期多解图
    # 波长 lam = 160 px, t1 实线 sin(2pi*x/160), t2 虚线向右移 40px (λ/4)
    pts1, pts2 = [], []
    for i in range(95):
        dx = i * 4
        x = 60 + dx
        if x > 435:
            break
        pts1.append((x, 185 - 48 * math.sin(2 * math.pi * dx / 160.0)))
        pts2.append((x, 185 - 48 * math.sin(2 * math.pi * (dx - 40) / 160.0)))

    parts = [
        _axes(55, 185, 395, 76, 'x', 'y'),
        _poly(pts1, '#1d4ed8', 2.8),
        _poly(pts2, '#dc2626', 2.4, '6,4'),
        _txt(100, 122, 't₁ 实线波形', 12, '#1d4ed8', 'middle', True),
        _txt(175, 122, 't₂ 虚线波形', 12, '#dc2626', 'middle', True),
        # 标注 Δx0 = λ/4
        '<line x1="100" y1="137" x2="100" y2="255" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="3,3"/>',
        '<line x1="140" y1="137" x2="140" y2="255" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="3,3"/>',
        '<line x1="260" y1="137" x2="260" y2="285" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="3,3"/>',
        _arrow(100, 245, 140, 245, '#15803d', 'arr-green', 2.2),
        _txt(148, 249, '右移最小 Δx₀ = λ/4', 12, '#15803d', 'start', True),
        _arrow(260, 275, 140, 275, '#b45309', 'arr-amber', 2.2),
        _txt(268, 279, '左移最小 λ - Δx₀ = 3λ/4', 12, '#b45309', 'start', True),

        _card(55, 298, 395, 52, '#eff6ff', '#bfdbfe'),
        _txt(70, 320, '传播距离通式：Δx右 = nλ + Δx₀，Δx左 = nλ + (λ - Δx₀)  (n = 0,1,2...)', 12, '#1e3a8a', 'start', True),
        _txt(70, 340, '波速通式：v = Δx / Δt，周期 T = λ / v', 12, '#334155'),

        _card(468, 82, 182, 268, '#f8fafc', '#cbd5e1'),
        _txt(559, 108, '多解筛选四步流程', 13, '#0f172a', 'middle', True),
        _txt(480, 140, '① 分方向：向右 / 向左', 12, '#1d4ed8', 'start', True),
        _txt(480, 162, '   不能漏掉反向平移可能', 12, '#334155'),
        _txt(480, 192, '② 加周期项：', 12, '#dc2626', 'start', True),
        _txt(480, 212, '   加 nλ 或 nT (n∈N)', 12, '#334155'),
        _txt(480, 242, '③ 代入限制条件：', 12, '#15803d', 'start', True),
        _txt(480, 262, '   如 Δt < T 或 v₁ < v < v₂', 12, '#334155'),
        _txt(480, 282, '   列不等式筛出合法整数 n', 12, '#334155'),
        _txt(480, 316, '④ 仅当波源振动图给定时', 12, '#b45309', 'start', True),
        _txt(480, 336, '   方可定唯一方向', 12, '#334155'),
    ]
    return _wrap_svg('PHY-WAVE-0010', '机械波间隔 Δt 后的双向平移周期多解图', '时间周期性与空间周期性叠加，需双向列通式再不等式筛选', '\n'.join(parts))


def _draw_wave_0011():
    # 同相双波源波峰波谷线叠加（加强区 vs 减弱区）
    parts = [
        '<defs><clipPath id="clip-interf"><rect x="30" y="76" width="390" height="276" rx="8"/></clipPath></defs>',
        '<rect x="30" y="76" width="390" height="276" rx="8" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.2"/>',
        '<g clip-path="url(#clip-interf)">',
    ]
    s1 = (155, 298)
    s2 = (295, 298)
    # Concentric circles: radii 40, 80, 120, 160, 200, 240 (peaks solid), 20, 60, 100, 140, 180, 220 (troughs dashed)
    for r in range(20, 260, 20):
        is_peak = (r % 40 == 0)
        dash = '' if is_peak else ' stroke-dasharray="5,4"'
        col = '#1d4ed8' if is_peak else '#60a5fa'
        w = '1.8' if is_peak else '1.3'
        parts.append(f'  <circle cx="{s1[0]}" cy="{s1[1]}" r="{r}" fill="none" stroke="{col}" stroke-width="{w}"{dash}/>')
        col2 = '#0f766e' if is_peak else '#5eead4'
        parts.append(f'  <circle cx="{s2[0]}" cy="{s2[1]}" r="{r}" fill="none" stroke="{col2}" stroke-width="{w}"{dash}/>')

    # 计算并标出交点：加强点(同为peak或同为trough)与减弱点(一peak一trough)
    d = s2[0] - s1[0]  # 140
    for r1 in range(40, 230, 20):
        for r2 in range(40, 230, 20):
            if r1 + r2 <= d or abs(r1 - r2) >= d:
                continue
            dx = (r1*r1 - r2*r2 + d*d) / (2 * d)
            dy2 = r1*r1 - dx*dx
            if dy2 <= 0:
                continue
            iy = s1[1] - math.sqrt(dy2)
            ix = s1[0] + dx
            if 48 <= ix <= 405 and 92 <= iy <= 286:
                p1 = (r1 % 40 == 0)
                p2 = (r2 % 40 == 0)
                if p1 and p2:
                    parts.append(f'  <circle cx="{ix:.1f}" cy="{iy:.1f}" r="4.5" fill="#dc2626"/>')
                elif (not p1) and (not p2):
                    parts.append(f'  <circle cx="{ix:.1f}" cy="{iy:.1f}" r="4" fill="#f97316"/>')
                else:
                    parts.append(f'  <circle cx="{ix:.1f}" cy="{iy:.1f}" r="4" fill="#ffffff" stroke="#475569" stroke-width="1.8"/>')

    parts.append(f'  <circle cx="{s1[0]}" cy="{s1[1]}" r="6" fill="#1d4ed8"/><text x="{s1[0]}" y="{s1[1]+18}" text-anchor="middle" font-size="12" fill="#1d4ed8" font-weight="bold">S₁</text>')
    parts.append(f'  <circle cx="{s2[0]}" cy="{s2[1]}" r="6" fill="#0f766e"/><text x="{s2[0]}" y="{s2[1]+18}" text-anchor="middle" font-size="12" fill="#0f766e" font-weight="bold">S₂</text>')
    parts.append('</g>')

    parts.extend([
        _card(436, 78, 214, 274, '#f8fafc', '#cbd5e1'),
        _txt(543, 102, '双波源稳定干涉图例与判据', 13, '#0f172a', 'middle', True),
        '<line x1="452" y1="126" x2="484" y2="126" stroke="#1d4ed8" stroke-width="2"/>',
        _txt(492, 130, '实线：波峰  |  虚线：波谷', 12, '#334155'),
        '<circle cx="464" cy="154" r="5" fill="#dc2626"/>',
        _txt(478, 158, '峰峰/谷谷相遇：振动加强点', 12, '#dc2626', 'start', True),
        '<circle cx="464" cy="180" r="4.5" fill="#fff" stroke="#475569" stroke-width="2"/>',
        _txt(478, 184, '峰谷相遇：振动减弱点', 12, '#475569', 'start', True),
        _txt(450, 214, '同相双波源路程差 Δr = |r₁-r₂|：', 12, '#0f172a', 'start', True),
        _txt(450, 236, '• 加强：Δr = nλ，振幅 A = A₁+A₂', 12, '#dc2626'),
        _txt(450, 258, '• 减弱：Δr = (n+½)λ，振幅 |A₁-A₂|', 12, '#475569'),
        _card(448, 274, 190, 68, '#fef2f2', '#fecaca'),
        _txt(458, 295, '注意：加强点也在原地上下振动，', 12, '#991b1b', 'start', True),
        _txt(458, 315, '并非永远停在波峰！某时刻位移', 12, '#991b1b'),
        _txt(458, 333, '也可以等于 0。', 12, '#991b1b'),
    ])
    return _wrap_svg('PHY-WAVE-0011', '同相双波源波的叠加与稳定干涉图样', '实线表波峰、虚线表波谷，加强区与减弱区空间位置稳定', '\n'.join(parts))


def _draw_wave_0012():
    # 驻波：波节 N、波腹 A、包络线与同段同相/跨节反相
    # 3 half-wavelengths from x=60 to x=420 (each half-wave 120px)
    pts_top, pts_bot, pts_mid = [], [], []
    for i in range(91):
        dx = i * 4
        x = 60 + dx
        amp = 64 * math.sin(math.pi * dx / 120.0)
        pts_top.append((x, 200 - amp))
        pts_bot.append((x, 200 + amp))
        pts_mid.append((x, 200 - 0.55 * amp))

    parts = [
        '<line x1="48" y1="200" x2="432" y2="200" stroke="#94a3b8" stroke-width="1.6" stroke-dasharray="4,3"/>',
        _poly(pts_top, '#1d4ed8', 2.8),
        _poly(pts_bot, '#1d4ed8', 2.2, '6,4'),
        _poly(pts_mid, '#0f766e', 1.8),
        # 波节 N
        '<circle cx="60" cy="200" r="5" fill="#dc2626"/>', _txt(60, 222, 'N', 12, '#dc2626', 'middle', True),
        '<circle cx="180" cy="200" r="5" fill="#dc2626"/>', _txt(180, 222, 'N', 12, '#dc2626', 'middle', True),
        '<circle cx="300" cy="200" r="5" fill="#dc2626"/>', _txt(300, 222, 'N', 12, '#dc2626', 'middle', True),
        '<circle cx="420" cy="200" r="5" fill="#dc2626"/>', _txt(420, 222, 'N', 12, '#dc2626', 'middle', True),
        # 波腹 A 与同段同相/跨节反相箭头
        '<circle cx="120" cy="136" r="4" fill="#15803d"/>', _txt(120, 124, '波腹 A (2A)', 12, '#15803d', 'middle', True),
        _arrow(102, 196, 102, 165, '#15803d', 'arr-green', 2.0),
        _arrow(138, 196, 138, 165, '#15803d', 'arr-green', 2.0),
        _arrow(222, 204, 222, 235, '#b45309', 'arr-amber', 2.0),
        _arrow(258, 204, 258, 235, '#b45309', 'arr-amber', 2.0),
        _txt(240, 280, '波腹 A', 12, '#b45309', 'middle', True),
        # 间距标注 λ/2
        '<line x1="180" y1="305" x2="300" y2="305" stroke="#1e293b" stroke-width="1.8" marker-start="url(#arr-ink)" marker-end="url(#arr-ink)"/>',
        _txt(240, 326, '相邻两波节间距 = λ / 2', 12, '#0f172a', 'middle', True),

        _card(452, 82, 198, 268, '#f8fafc', '#cbd5e1'),
        _txt(551, 108, '驻波四条核心特征', 13, '#0f172a', 'middle', True),
        _txt(464, 138, '1. 形成条件：', 12, '#1d4ed8', 'start', True),
        _txt(464, 158, '   两列振幅、频率、波速相同', 12, '#334155'),
        _txt(464, 176, '   的波相向传播叠加而成', 12, '#334155'),
        _txt(464, 206, '2. 波节(N)与波腹(A)：', 12, '#dc2626', 'start', True),
        _txt(464, 226, '   N 始终静止；A 振幅最大', 12, '#334155'),
        _txt(464, 246, '   相邻 N 间距 = 相邻 A 间距 = λ/2', 12, '#334155'),
        _txt(464, 276, '3. 相位规律：', 12, '#15803d', 'start', True),
        _txt(464, 296, '   同段内各点振动完全同相；', 12, '#334155'),
        _txt(464, 316, '   跨过波节两侧各点反相', 12, '#b45309', 'start', True),
        _txt(464, 338, '4. 能量不向外净传播', 12, '#475569'),
    ]
    return _wrap_svg('PHY-WAVE-0012', '驻波的波节、波腹分布与同段同相规律', '相邻波节间质点步调一致（同相），跨节两侧步调相反', '\n'.join(parts))


def _draw_wave_0013():
    # 宽缝直进 vs 窄缝明显衍射对比图
    parts = [
        _card(28, 80, 298, 270, '#f8fafc', '#cbd5e1'),
        _txt(177, 104, '宽缝（d ≫ λ）：几乎沿直线传播', 13, '#1e3a8a', 'middle', True),
        # 入射平面波
        '<line x1="65" y1="130" x2="65" y2="300" stroke="#1d4ed8" stroke-width="2.2"/>',
        '<line x1="90" y1="130" x2="90" y2="300" stroke="#1d4ed8" stroke-width="2.2"/>',
        '<line x1="115" y1="130" x2="115" y2="300" stroke="#1d4ed8" stroke-width="2.2"/>',
        _arrow(65, 215, 130, 215, '#1d4ed8', 'arr-blue', 2.0),
        # 宽缝挡板
        '<rect x="142" y="116" width="12" height="50" fill="#334155"/>',
        '<rect x="142" y="264" width="12" height="52" fill="#334155"/>',
        _txt(148, 220, 'd', 12, '#dc2626', 'middle', True),
        # 透射平直波面（边缘微弯）
        '<path d="M 180 166 L 180 264" stroke="#1d4ed8" stroke-width="2.2"/>',
        '<path d="M 205 164 Q 209 215 205 266" fill="none" stroke="#1d4ed8" stroke-width="2.2"/>',
        '<path d="M 230 162 Q 236 215 230 268" fill="none" stroke="#1d4ed8" stroke-width="2.2"/>',
        '<path d="M 255 160 Q 263 215 255 270" fill="none" stroke="#1d4ed8" stroke-width="2.2"/>',
        _txt(177, 336, '阴影区边界清晰，衍射现象不明显', 12, '#475569', 'middle'),

        _card(354, 80, 298, 270, '#f8fafc', '#cbd5e1'),
        _txt(503, 104, '窄缝（d ≲ λ）：明显圆弧衍射', 13, '#dc2626', 'middle', True),
        '<line x1="390" y1="130" x2="390" y2="300" stroke="#1d4ed8" stroke-width="2.2"/>',
        '<line x1="415" y1="130" x2="415" y2="300" stroke="#1d4ed8" stroke-width="2.2"/>',
        '<line x1="440" y1="130" x2="440" y2="300" stroke="#1d4ed8" stroke-width="2.2"/>',
        # 窄缝挡板
        '<rect x="466" y="116" width="12" height="90" fill="#334155"/>',
        '<rect x="466" y="224" width="12" height="92" fill="#334155"/>',
        _txt(472, 219, 'd', 12, '#dc2626', 'middle', True),
        # 同心半圆波面
        '<path d="M 478 190 A 25 25 0 0 1 478 240" fill="none" stroke="#dc2626" stroke-width="2.2"/>',
        '<path d="M 478 165 A 50 50 0 0 1 478 265" fill="none" stroke="#dc2626" stroke-width="2.2"/>',
        '<path d="M 478 140 A 75 75 0 0 1 478 290" fill="none" stroke="#dc2626" stroke-width="2.2"/>',
        '<path d="M 478 118 A 97 97 0 0 1 478 312" fill="none" stroke="#dc2626" stroke-width="2.2"/>',
        _txt(503, 336, '波绕进挡板后方阴影区，且波长 λ 不变', 12, '#dc2626', 'middle', True),
    ]
    return _wrap_svg('PHY-WAVE-0013', '波的明显衍射条件：障碍尺度与波长比较', '只有当孔或障碍物尺寸 d 与波长 λ 相当或更小时才明显', '\n'.join(parts))


def _draw_wave_0014():
    # 多普勒效应：波源向右移动挤压前方波面
    parts = [
        # 4个不同时刻发出的圆波面，圆心向右移
        '<circle cx="230" cy="200" r="112" fill="none" stroke="#93c5fd" stroke-width="1.8"/>',
        '<circle cx="258" cy="200" r="84" fill="none" stroke="#60a5fa" stroke-width="2.0"/>',
        '<circle cx="286" cy="200" r="56" fill="none" stroke="#3b82f6" stroke-width="2.2"/>',
        '<circle cx="314" cy="200" r="28" fill="none" stroke="#1d4ed8" stroke-width="2.4"/>',
        '<circle cx="342" cy="200" r="6" fill="#dc2626"/>',
        _arrow(348, 200, 398, 200, '#dc2626', 'arr-red', 2.6),
        _txt(376, 188, '波源 v_s', 12, '#dc2626', 'middle', True),
        # 左侧观察者
        '<circle cx="66" cy="200" r="14" fill="#e2e8f0" stroke="#334155" stroke-width="2"/>',
        _txt(66, 204, '甲', 12, '#0f172a', 'middle', True),
        _txt(66, 232, '远离去：λ" 变大', 12, '#0f766e', 'middle', True),
        _txt(66, 250, 'f" < f源（音调低）', 12, '#0f766e', 'middle', True),
        # 右侧观察者
        '<circle cx="425" cy="200" r="14" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>',
        _txt(425, 204, '乙', 12, '#991b1b', 'middle', True),
        _txt(406, 234, '迎面来：波面挤压 λ\' 变小', 12, '#dc2626', 'middle', True),
        _txt(406, 252, 'f\' > f源（音调高）', 12, '#dc2626', 'middle', True),

        _card(460, 82, 190, 266, '#f8fafc', '#cbd5e1'),
        _txt(555, 108, '多普勒效应机制对比', 13, '#0f172a', 'middle', True),
        _txt(472, 138, '1. 共同规律：', 12, '#1d4ed8', 'start', True),
        _txt(472, 158, '   相互靠近 → f接 > f源', 12, '#dc2626', 'start', True),
        _txt(472, 178, '   相互远离 → f接 < f源', 12, '#0f766e', 'start', True),
        _txt(472, 208, '2. 机制差异（关键）：', 12, '#b45309', 'start', True),
        _txt(472, 228, '   • 波源动：挤压/拉长波长 λ', 12, '#334155'),
        _txt(472, 248, '   • 观察者动：λ 不变，改变', 12, '#334155'),
        _txt(472, 266, '     单位时间迎面穿过波数', 12, '#334155'),
        _txt(472, 298, '3. 介质波速 v 始终不变，', 12, '#1e3a8a', 'start', True),
        _txt(472, 318, '   波源固有频率 f源 也不变', 12, '#1e3a8a'),
    ]
    return _wrap_svg('PHY-WAVE-0014', '多普勒效应：波源移动与观察者接收频率变化', '波源移动改变空间波长，靠近接收频率变高、远离变低', '\n'.join(parts))


def _draw_wave_0015():
    # 绳波固定端半波倒相反射 vs 自由端同相反射
    parts = [
        _card(28, 78, 624, 134, '#f8fafc', '#cbd5e1'),
        _txt(44, 102, '① 固定端反射（墙面死结，位移恒为 0）→ 存在半波损失（反相 π）', 13, '#dc2626', 'start', True),
        '<line x1="56" y1="168" x2="290" y2="168" stroke="#334155" stroke-width="2"/>',
        '<path d="M 120 168 Q 160 112 200 168" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2.8"/>',
        _arrow(212, 146, 256, 146, '#1d4ed8', 'arr-blue', 2.2),
        _txt(234, 136, '入射波', 12, '#1d4ed8', 'middle', True),
        '<rect x="290" y="118" width="12" height="84" fill="#475569"/>',
        '<circle cx="290" cy="168" r="4.5" fill="#dc2626"/>',
        _arrow(318, 155, 362, 155, '#64748b', 'arr-gray', 2.2),
        _txt(340, 145, '反射后', 12, '#475569', 'middle'),
        '<line x1="382" y1="168" x2="616" y2="168" stroke="#334155" stroke-width="2"/>',
        '<path d="M 460 168 Q 500 218 540 168" fill="#fee2e2" stroke="#dc2626" stroke-width="2.8"/>',
        _arrow(448, 186, 404, 186, '#dc2626', 'arr-red', 2.2),
        '<rect x="616" y="118" width="12" height="84" fill="#475569"/>',
        _txt(578, 198, '波峰变波谷', 12, '#dc2626', 'middle', True),

        _card(28, 224, 624, 134, '#f8fafc', '#cbd5e1'),
        _txt(44, 248, '② 自由端反射（光滑轻环，可自由上下滑）→ 无半波损失（同相）', 13, '#15803d', 'start', True),
        '<line x1="56" y1="316" x2="290" y2="316" stroke="#334155" stroke-width="2"/>',
        '<path d="M 120 316 Q 160 260 200 316" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2.8"/>',
        _arrow(212, 294, 256, 294, '#1d4ed8', 'arr-blue', 2.2),
        '<line x1="294" y1="260" x2="294" y2="346" stroke="#334155" stroke-width="4"/>',
        '<circle cx="294" cy="316" r="6" fill="#ffffff" stroke="#15803d" stroke-width="2.6"/>',
        _arrow(318, 300, 362, 300, '#64748b', 'arr-gray', 2.2),
        '<line x1="382" y1="316" x2="616" y2="316" stroke="#334155" stroke-width="2"/>',
        '<path d="M 460 316 Q 500 260 540 316" fill="#dcfce7" stroke="#15803d" stroke-width="2.8"/>',
        _arrow(448, 294, 404, 294, '#15803d', 'arr-green', 2.2),
        '<line x1="620" y1="260" x2="620" y2="346" stroke="#334155" stroke-width="4"/>',
        '<circle cx="620" cy="316" r="6" fill="#ffffff" stroke="#15803d" stroke-width="2.6"/>',
        _txt(578, 338, '波峰仍为波峰', 12, '#15803d', 'middle', True),
    ]
    return _wrap_svg('PHY-WAVE-0015', '机械波固定端与自由端边界反射相位对比', '固定端因反作用力倒相 π（半波损失）；自由端同相反射', '\n'.join(parts))


# ---------------------------------------------------------------------------
# 三、光学 OPT (7)
# ---------------------------------------------------------------------------

def _draw_opt_0001():
    # 光杠杆：平面镜绕入射点 O 旋转 θ，反射光线偏转 2θ
    ox, oy = 220, 260
    # 初始镜面 M1 水平 (100..340, y=260), 法线 N1 竖直向上
    # 入射光线从 (120, 120) 射到 O(220, 260) -> 入射角约 35.5°
    # 初始反射光线射向 (320, 120)
    # 镜面顺时针旋转 θ = 18° 后：法线 N2 顺时针转 18°，新反射光线相对 N2 偏转 35.5+18=53.5°，即相对竖直偏转 35.5+36=71.5°
    th = math.radians(18)
    m2x1 = ox - 115 * math.cos(th)
    m2y1 = oy - 115 * math.sin(th)
    m2x2 = ox + 115 * math.cos(th)
    m2y2 = oy + 115 * math.sin(th)
    n2x = ox + 130 * math.sin(th)
    n2y = oy - 130 * math.cos(th)
    inc_ang = math.atan2(100, 140)  # ~35.5 deg
    ref2_ang = inc_ang + 2 * th
    r2x = ox + 165 * math.sin(ref2_ang)
    r2y = oy - 165 * math.cos(ref2_ang)

    parts = [
        # 镜面 M1
        f'<line x1="90" y1="{oy}" x2="350" y2="{oy}" stroke="#334155" stroke-width="4"/>',
        _txt(84, oy + 18, '初态镜面 M₁', 12, '#334155', 'start', True),
        # 旋转后镜面 M2
        f'<line x1="{m2x1:.1f}" y1="{m2y1:.1f}" x2="{m2x2:.1f}" y2="{m2y2:.1f}" stroke="#0f766e" stroke-width="3" stroke-dasharray="6,4"/>',
        _txt(m2x2 - 10, m2y2 + 18, '旋转 θ 后 M₂', 12, '#0f766e', 'end', True),
        # 法线 N1, N2
        f'<line x1="{ox}" y1="{oy}" x2="{ox}" y2="112" stroke="#94a3b8" stroke-width="1.6" stroke-dasharray="4,3"/>',
        _txt(ox - 6, 114, 'N₁', 12, '#64748b', 'end', True),
        f'<line x1="{ox}" y1="{oy}" x2="{n2x:.1f}" y2="{n2y:.1f}" stroke="#0f766e" stroke-width="1.6" stroke-dasharray="4,3"/>',
        _txt(n2x + 4, n2y - 4, 'N₂', 12, '#0f766e', 'start', True),
        # 入射光
        _arrow(120, 120, ox, oy, '#1d4ed8', 'arr-blue', 2.8),
        _txt(116, 114, '入射光 A', 12, '#1d4ed8', 'middle', True),
        # 原反射光 B1
        _arrow(ox, oy, 320, 120, '#64748b', 'arr-gray', 2.4, '5,4'),
        _txt(325, 114, '原反射光 B₁', 12, '#64748b', 'start', True),
        # 新反射光 B2
        _arrow(ox, oy, r2x, r2y, '#dc2626', 'arr-red', 2.8),
        _txt(r2x + 6, r2y + 4, '新反射光 B₂', 12, '#dc2626', 'start', True),
        # 入射点 O 与偏转角标注
        f'<circle cx="{ox}" cy="{oy}" r="4.5" fill="#0f172a"/>',
        _txt(ox - 8, oy + 18, 'O', 12, '#0f172a', 'end', True),
        _txt(330, 178, '夹角 ∠B₁OB₂ = 2θ', 13, '#dc2626', 'start', True),
        _txt(245, 294, '镜面转 θ', 12, '#0f766e', 'start', True),

        _card(460, 82, 190, 266, '#f8fafc', '#cbd5e1'),
        _txt(555, 108, '光杠杆放大推导链', 13, '#0f172a', 'middle', True),
        _txt(472, 140, '1. 镜面绕 O 转 θ', 12, '#0f766e', 'start', True),
        _txt(472, 160, '   ⇒ 法线也跟着转 θ', 12, '#334155'),
        _txt(472, 190, '2. 入射光不动 ⇒ 入射角', 12, '#1d4ed8', 'start', True),
        _txt(472, 210, '   i\' = i + θ，反射角同步变', 12, '#334155'),
        _txt(472, 240, '3. 反射光线偏转角 = 2θ', 12, '#dc2626', 'start', True),
        _txt(472, 262, '   光斑位移 Δy ≈ L·tan(2θ)', 12, '#334155'),
        _txt(472, 296, '口诀：镜转 θ，法线转 θ，', 12, '#b45309', 'start', True),
        _txt(472, 316, '反射光线偏转 2θ（双倍放大）', 12, '#b45309', 'start', True),
    ]
    return _wrap_svg('PHY-OPT-0001', '平面镜旋转光杠杆效应（镜转 θ，光转 2θ）', '入射光线固定不变时，平面镜转过 θ 角将使反射光线偏转 2θ', '\n'.join(parts))


def _draw_opt_0004():
    # 平行玻璃板上下两界面两次折射出射平行侧移图
    parts = [
        # 玻璃砖
        '<rect x="70" y="155" width="350" height="96" fill="#dbeafe" fill-opacity="0.7" stroke="#1d4ed8" stroke-width="2.2"/>',
        _txt(395, 208, '玻璃 n', 13, '#1e3a8a', 'end', True),
        _txt(395, 142, '空气 n₀=1', 12, '#475569', 'end'),
        _txt(395, 274, '空气 n₀=1', 12, '#475569', 'end'),
        # 厚度 d 标注
        '<line x1="86" y1="155" x2="86" y2="251" stroke="#334155" stroke-width="1.6" marker-start="url(#arr-ink)" marker-end="url(#arr-ink)"/>',
        _txt(94, 207, 'd', 13, '#334155', 'start', True),
        # 法线1 at x=175, 法线2 at x=228
        '<line x1="175" y1="100" x2="175" y2="265" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4,3"/>',
        '<line x1="228" y1="145" x2="228" y2="320" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4,3"/>',
        # 光路：入射 (105, 85) -> (175, 155) -> (228, 251) -> (318, 341)
        _arrow(105, 85, 175, 155, '#dc2626', 'arr-red', 2.8),
        '<line x1="175" y1="155" x2="228" y2="251" stroke="#dc2626" stroke-width="2.8"/>',
        _arrow(228, 251, 318, 341, '#dc2626', 'arr-red', 2.8),
        # 原方向虚线延长 (175, 155) -> (361, 341)
        '<line x1="175" y1="155" x2="361" y2="341" stroke="#64748b" stroke-width="1.8" stroke-dasharray="6,4"/>',
        # 侧移 Δx 垂线
        '<line x1="286" y1="266" x2="255" y2="297" stroke="#15803d" stroke-width="2.2" marker-start="url(#arr-green)" marker-end="url(#arr-green)"/>',
        _txt(285, 296, '侧移 Δx', 12, '#15803d', 'start', True),
        _txt(152, 122, 'i', 13, '#dc2626', 'middle', True),
        _txt(188, 200, 'r', 13, '#1d4ed8', 'start', True),
        _txt(252, 318, 'i\'=i (平行)', 12, '#dc2626', 'start', True),

        _card(442, 82, 208, 266, '#f8fafc', '#cbd5e1'),
        _txt(546, 108, '平行玻璃板四条核心性质', 13, '#0f172a', 'middle', True),
        _txt(454, 138, '1. 方向不变：', 12, '#1d4ed8', 'start', True),
        _txt(454, 158, '   上界面折射角 = 下界面入射角', 12, '#334155'),
        _txt(454, 176, '   外侧介质相同时出射角 i\' = i', 12, '#334155'),
        _txt(454, 206, '2. 不会发生全反射：', 12, '#dc2626', 'start', True),
        _txt(454, 226, '   sin r = sin i / n < 1/n = sin C', 12, '#334155'),
        _txt(454, 246, '   故下界面必能射出！', 12, '#dc2626'),
        _txt(454, 276, '3. 侧移公式：', 12, '#15803d', 'start', True),
        _txt(454, 296, '   Δx = d·sin(i-r) / cos r', 12, '#0f172a', 'start', True),
        _txt(454, 324, '4. 垂直观察视深：h视 ≈ h实 / n', 12, '#b45309', 'start', True),
    ]
    return _wrap_svg('PHY-OPT-0004', '平行玻璃板两次折射的平行侧移与不发生全反射', '两表面平行且外侧介质相同，出射光线平行于原方向侧移 Δx', '\n'.join(parts))


def _draw_opt_0005():
    # 白光过三棱镜色散：红偏小、紫偏大，向底边偏折
    parts = [
        # 三棱镜：顶 (225, 110), 左底 (125, 300), 右底 (325, 300)
        '<polygon points="225,110 125,300 325,300" fill="#e0f2fe" fill-opacity="0.7" stroke="#0369a1" stroke-width="2.5"/>',
        _txt(225, 102, '顶角 A', 12, '#0369a1', 'middle', True),
        _txt(225, 318, '底边（光线两次折向底边）', 12, '#334155', 'middle'),
        # 白光入射 (55, 225) -> (180, 195)
        _arrow(55, 225, 180, 195, '#1e293b', 'arr-ink', 3.0),
        _txt(85, 200, '白光', 13, '#0f172a', 'middle', True),
        # 内部色散两极限射线
        '<line x1="180" y1="195" x2="275" y2="205" stroke="#dc2626" stroke-width="2.2"/>',
        '<line x1="180" y1="195" x2="288" y2="230" stroke="#7c3aed" stroke-width="2.2"/>',
        # 出射至屏幕
        _arrow(275, 205, 405, 232, '#dc2626', 'arr-red', 2.4),
        _arrow(288, 230, 405, 290, '#7c3aed', 'arr-purple', 2.4),
        '<line x1="278" y1="212" x2="405" y2="252" stroke="#f59e0b" stroke-width="1.6"/>',
        '<line x1="282" y1="218" x2="405" y2="266" stroke="#16a34a" stroke-width="1.6"/>',
        '<line x1="285" y1="224" x2="405" y2="278" stroke="#2563eb" stroke-width="1.6"/>',
        # 光屏
        '<rect x="408" y="218" width="8" height="86" fill="#475569"/>',
        _txt(422, 234, '红光（偏折最小）', 12, '#dc2626', 'start', True),
        _txt(422, 292, '紫光（偏折最大）', 12, '#7c3aed', 'start', True),

        _card(452, 82, 198, 266, '#f8fafc', '#cbd5e1'),
        _txt(551, 108, '七色光光学量单调序列', 13, '#0f172a', 'middle', True),
        _txt(464, 138, '红 → 橙 → 黄 → 绿 → 青 → 蓝 → 紫', 12, '#0f172a', 'start', True),
        _txt(464, 168, '• 频率 ν 增大；能量 hν 增大', 12, '#7c3aed'),
        _txt(464, 194, '• 介质折射率 n 增大（n红 < n紫）', 12, '#dc2626', 'start', True),
        _txt(464, 220, '• 棱镜偏折角 δ 增大', 12, '#334155'),
        _txt(464, 246, '• 介质中波速 v = c/n 减小', 12, '#1d4ed8'),
        _txt(464, 272, '• 波长 λ = v/ν 减小', 12, '#1d4ed8'),
        _txt(464, 298, '• 全反射临界角 sin C = 1/n 减小', 12, '#b45309', 'start', True),
        _txt(464, 324, '（紫光最易发生全反射）', 12, '#7c3aed', 'start', True),
    ]
    return _wrap_svg('PHY-OPT-0005', '白光通过三棱镜的色散与七色光性质序列', '介质对紫光折射率更大导致偏折角更大，在棱镜中均向底边偏折', '\n'.join(parts))


def _draw_opt_0006():
    # 杨氏双缝干涉光程差 d sinθ 与等间距条纹
    parts = [
        # 双缝挡板 x=110: S1(110, 175), S2(110, 245) => d=70
        '<rect x="106" y="100" width="8" height="68" fill="#334155"/>',
        '<rect x="106" y="182" width="8" height="56" fill="#334155"/>',
        '<rect x="106" y="252" width="8" height="72" fill="#334155"/>',
        _txt(96, 178, 'S₁', 12, '#1d4ed8', 'end', True),
        _txt(96, 250, 'S₂', 12, '#1d4ed8', 'end', True),
        '<line x1="80" y1="175" x2="80" y2="245" stroke="#1e293b" stroke-width="1.6" marker-start="url(#arr-ink)" marker-end="url(#arr-ink)"/>',
        _txt(72, 214, 'd', 13, '#1e293b', 'end', True),
        # 中轴线
        '<line x1="110" y1="210" x2="390" y2="210" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="4,3"/>',
        # 光屏 x=390, P点在 (390, 128)
        '<rect x="390" y="96" width="10" height="232" fill="#475569"/>',
        '<circle cx="390" cy="128" r="4" fill="#dc2626"/>',
        _txt(382, 124, 'P', 12, '#dc2626', 'end', True),
        _txt(382, 214, 'O', 12, '#475569', 'end'),
        # 两条光线 S1->P, S2->P
        '<line x1="110" y1="175" x2="390" y2="128" stroke="#1d4ed8" stroke-width="2.2"/>',
        '<line x1="110" y1="245" x2="390" y2="128" stroke="#dc2626" stroke-width="2.2"/>',
        # 垂线标出光程差 Δr = d sinθ (从 S1 作垂线交 S2P 于 M)
        '<line x1="110" y1="175" x2="136" y2="234" stroke="#15803d" stroke-width="2" stroke-dasharray="3,2"/>',
        _txt(144, 248, 'Δr = d sinθ ≈ d·x/L', 12, '#15803d', 'start', True),
        # 屏距 L 标注
        '<line x1="110" y1="338" x2="390" y2="338" stroke="#334155" stroke-width="1.6" marker-start="url(#arr-ink)" marker-end="url(#arr-ink)"/>',
        _txt(250, 354, 'L (L ≫ d)', 12, '#334155', 'middle', True),
        # 右侧等间距条纹示意
        '<rect x="410" y="96" width="32" height="232" fill="#0f172a"/>',
        '<rect x="412" y="106" width="28" height="14" fill="#fca5a5"/>',
        '<rect x="412" y="138" width="28" height="14" fill="#fca5a5"/>',
        '<rect x="412" y="170" width="28" height="14" fill="#fca5a5"/>',
        '<rect x="412" y="202" width="28" height="14" fill="#ef4444"/>',
        '<rect x="412" y="234" width="28" height="14" fill="#fca5a5"/>',
        '<rect x="412" y="266" width="28" height="14" fill="#fca5a5"/>',
        '<rect x="412" y="298" width="28" height="14" fill="#fca5a5"/>',

        _card(458, 82, 192, 266, '#f8fafc', '#cbd5e1'),
        _txt(554, 108, '双缝干涉条纹公式', 13, '#0f172a', 'middle', True),
        _txt(470, 140, '1. 亮暗条纹条件（Δr）：', 12, '#1d4ed8', 'start', True),
        _txt(470, 162, '   • 亮纹：Δr = kλ (k=0,1,2...)', 12, '#dc2626'),
        _txt(470, 184, '   • 暗纹：Δr = (k+½)λ', 12, '#334155'),
        _txt(470, 216, '2. 相邻亮（暗）纹间距：', 12, '#15803d', 'start', True),
        _txt(470, 240, '   Δx = (L / d) · λ', 14, '#0f172a', 'start', True),
        _txt(470, 268, '3. 跨条纹计数规律：', 12, '#b45309', 'start', True),
        _txt(470, 288, '   第 n₁ 到第 n₂ 条亮纹间', 12, '#334155'),
        _txt(470, 308, '   有 (n₂ - n₁) 个条纹间距 Δx', 12, '#334155'),
        _txt(470, 334, '（注意：白光干涉中央为白亮纹）', 12, '#475569'),
    ]
    return _wrap_svg('PHY-OPT-0006', '杨氏双缝干涉几何光程差与等间距条纹', '利用 L ≫ d 近似导出 Δr ≈ dx/L 与等宽条纹间距公式', '\n'.join(parts))


def _draw_opt_0007():
    # 空气劈尖薄膜等厚干涉
    parts = [
        # 上下两块玻璃板形成空气劈尖：左顶点 (75, 250)，底板水平到 (400, 250)，上板斜向上到 (400, 180)
        '<rect x="75" y="250" width="325" height="22" fill="#cbd5e1" stroke="#334155" stroke-width="2"/>',
        '<polygon points="75,250 400,180 400,158 75,228" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>',
        # 右端垫片
        '<rect x="382" y="210" width="18" height="40" fill="#f59e0b" stroke="#b45309" stroke-width="1.5"/>',
        _txt(406, 234, '薄片', 12, '#b45309', 'start', True),
        _txt(90, 265, '劈尖棱边（厚度 e=0，此处半波损失呈暗纹！）', 12, '#dc2626', 'start', True),
        # 入射光垂直向下在 x=255
        _arrow(255, 102, 255, 190, '#1d4ed8', 'arr-blue', 2.4),
        # 光线1 从上板下表面反射；光线2 穿入空气再从下板上表面反射
        '<line x1="255" y1="211" x2="255" y2="250" stroke="#dc2626" stroke-width="2.0" stroke-dasharray="3,2"/>',
        _arrow(248, 211, 248, 110, '#15803d', 'arr-green', 2.0),
        _arrow(263, 250, 263, 110, '#dc2626', 'arr-red', 2.0),
        _txt(238, 128, '① 上板底反射', 12, '#15803d', 'end', True),
        _txt(272, 128, '② 下板顶反射(半波损失)', 12, '#dc2626', 'start', True),
        # 俯视条纹示意
        '<rect x="75" y="294" width="325" height="38" fill="#0f172a" rx="4"/>',
        '<rect x="108" y="296" width="14" height="34" fill="#fca5a5"/>',
        '<rect x="148" y="296" width="14" height="34" fill="#fca5a5"/>',
        '<rect x="188" y="296" width="14" height="34" fill="#fca5a5"/>',
        '<rect x="228" y="296" width="14" height="34" fill="#fca5a5"/>',
        '<rect x="268" y="296" width="14" height="34" fill="#fca5a5"/>',
        '<rect x="308" y="296" width="14" height="34" fill="#fca5a5"/>',
        '<rect x="348" y="296" width="14" height="34" fill="#fca5a5"/>',
        _txt(238, 350, '俯视：平行等间距等厚明暗条纹（左端棱边为第一条暗纹）', 12, '#0f172a', 'middle', True),

        _card(452, 82, 198, 266, '#f8fafc', '#cbd5e1'),
        _txt(551, 108, '等厚干涉关键公式与检测', 13, '#0f172a', 'middle', True),
        _txt(464, 138, '1. 光程差（含半波损失）：', 12, '#dc2626', 'start', True),
        _txt(464, 158, '   Δr = 2ne + λ/2 (空气 n=1)', 12, '#0f172a', 'start', True),
        _txt(464, 186, '2. 同一条纹对应相同厚度 e', 12, '#1d4ed8', 'start', True),
        _txt(464, 206, '   劈角 θ 越小 → 条纹越疏', 12, '#334155'),
        _txt(464, 236, '3. 检验工件平整度口诀：', 12, '#15803d', 'start', True),
        _txt(464, 256, '   某处条纹“向左(薄处)弯”', 12, '#334155'),
        _txt(464, 276, '   ⇒ 说明该处提前达到厚度', 12, '#334155'),
        _txt(464, 296, '   ⇒ 被测工件此处“下凹”！', 12, '#b45309', 'start', True),
        _txt(464, 326, '（向厚处弯则对应“上凸”）', 12, '#475569'),
    ]
    return _wrap_svg('PHY-OPT-0007', '空气劈尖薄膜等厚干涉与平整度检验', '由薄膜上下两表面反射光相干叠加，同一条纹对应相同膜厚', '\n'.join(parts))


def _draw_opt_0008():
    # 单缝衍射中央宽亮纹与双缝干涉等宽条纹对比
    pts_int = []
    pts_diff = []
    for i in range(131):
        u = -3.2 + i * 0.049  # -3.2 to +3.2
        x = 240 + u * 55
        # 双缝干涉等幅余弦平方
        val_i = 68 * (math.cos(math.pi * u * 1.4) ** 2)
        pts_int.append((x, 168 - val_i))
        # 单缝衍射 sinc^2
        a = math.pi * u * 0.95
        sinc = 1.0 if abs(a) < 1e-4 else math.sin(a) / a
        val_d = 76 * (sinc ** 2)
        pts_diff.append((x, 326 - val_d))

    parts = [
        # 上区：双缝干涉
        _card(30, 76, 405, 134, '#f8fafc', '#cbd5e1'),
        _txt(44, 96, '① 双缝干涉：等间距、等亮度明暗条纹（Δx = Lλ/d）', 12.5, '#1d4ed8', 'start', True),
        '<line x1="55" y1="168" x2="420" y2="168" stroke="#64748b" stroke-width="1.5"/>',
        _poly(pts_int, '#1d4ed8', 2.4),
        # 条纹条带
        '<rect x="55" y="176" width="365" height="22" fill="#0f172a"/>',
        '<rect x="74" y="178" width="12" height="18" fill="#fca5a5"/>',
        '<rect x="113" y="178" width="12" height="18" fill="#fca5a5"/>',
        '<rect x="153" y="178" width="12" height="18" fill="#fca5a5"/>',
        '<rect x="193" y="178" width="12" height="18" fill="#fca5a5"/>',
        '<rect x="234" y="178" width="12" height="18" fill="#ef4444"/>',
        '<rect x="273" y="178" width="12" height="18" fill="#fca5a5"/>',
        '<rect x="313" y="178" width="12" height="18" fill="#fca5a5"/>',
        '<rect x="353" y="178" width="12" height="18" fill="#fca5a5"/>',
        '<rect x="393" y="178" width="12" height="18" fill="#fca5a5"/>',

        # 下区：单缝衍射
        _card(30, 222, 405, 136, '#f8fafc', '#cbd5e1'),
        _txt(44, 242, '② 单缝衍射：中央明纹最宽最亮，两侧窄且急剧变暗', 12.5, '#dc2626', 'start', True),
        '<line x1="55" y1="326" x2="420" y2="326" stroke="#64748b" stroke-width="1.5"/>',
        _poly(pts_diff, '#dc2626', 2.4),
        '<rect x="55" y="332" width="365" height="20" fill="#0f172a"/>',
        '<rect x="208" y="334" width="64" height="16" fill="#ef4444"/>',
        '<rect x="154" y="334" width="22" height="16" fill="#f87171"/>',
        '<rect x="304" y="334" width="22" height="16" fill="#f87171"/>',
        '<rect x="108" y="334" width="16" height="16" fill="#fecaca"/>',
        '<rect x="356" y="334" width="16" height="16" fill="#fecaca"/>',

        _card(450, 76, 200, 282, '#f8fafc', '#cbd5e1'),
        _txt(550, 102, '图样辨别三条准则', 13, '#0f172a', 'middle', True),
        _txt(462, 132, '1. 看中央与两侧宽度比：', 12, '#1d4ed8', 'start', True),
        _txt(462, 152, '   • 干涉：全部条纹等宽', 12, '#334155'),
        _txt(462, 172, '   • 衍射：中央宽 = 两侧 2 倍', 12, '#dc2626', 'start', True),
        _txt(462, 202, '2. 看亮度分布：', 12, '#15803d', 'start', True),
        _txt(462, 222, '   • 干涉：明纹亮度基本均匀', 12, '#334155'),
        _txt(462, 242, '   • 衍射：两侧亮度陡降', 12, '#334155'),
        _txt(462, 272, '3. 缝宽 a 与波长 λ 影响：', 12, '#b45309', 'start', True),
        _txt(462, 292, '   单缝越窄、波长越长，', 12, '#334155'),
        _txt(462, 312, '   中央亮纹越宽（明显衍射）', 12, '#334155'),
        _txt(462, 338, '   （孔/障碍物尺度 d ≲ λ）', 12, '#475569'),
    ]
    return _wrap_svg('PHY-OPT-0008', '单缝衍射与双缝干涉条纹图样及光强分布对比', '从中央亮纹宽度比例与两侧亮度衰减迅速区分两类图样', '\n'.join(parts))


def _draw_opt_0009():
    # 自然光过起偏器半强 + 马吕斯定律 cos²θ
    parts = [
        # 光轴
        '<line x1="48" y1="205" x2="625" y2="205" stroke="#94a3b8" stroke-width="1.6" stroke-dasharray="5,4"/>',
        # 自然光箭头群 (x=76)
        _txt(80, 128, '自然光 I₀', 13, '#0f172a', 'middle', True),
        '<circle cx="80" cy="205" r="24" fill="none" stroke="#64748b" stroke-width="1.4" stroke-dasharray="3,2"/>',
        '<line x1="80" y1="175" x2="80" y2="235" stroke="#1d4ed8" stroke-width="2.2"/>',
        '<line x1="50" y1="205" x2="110" y2="205" stroke="#1d4ed8" stroke-width="2.2"/>',
        '<line x1="59" y1="184" x2="101" y2="226" stroke="#1d4ed8" stroke-width="2.0"/>',
        '<line x1="59" y1="226" x2="101" y2="184" stroke="#1d4ed8" stroke-width="2.0"/>',
        _txt(80, 250, '各向均匀分布', 12, '#475569', 'middle'),
        _arrow(112, 205, 162, 205, '#1d4ed8', 'arr-blue', 2.4),

        # 起偏器 P1
        '<ellipse cx="188" cy="205" rx="18" ry="64" fill="#dbeafe" fill-opacity="0.7" stroke="#1d4ed8" stroke-width="2.4"/>',
        '<line x1="188" y1="150" x2="188" y2="260" stroke="#1e3a8a" stroke-width="2.6" stroke-dasharray="4,3"/>',
        _txt(188, 128, '起偏器 P₁', 13, '#1d4ed8', 'middle', True),
        _txt(188, 286, '透振方向(竖直)', 12, '#1d4ed8', 'middle'),
        _arrow(208, 205, 290, 205, '#dc2626', 'arr-red', 2.4),

        # 线偏振光 I1 = I0 / 2
        '<line x1="252" y1="175" x2="252" y2="235" stroke="#dc2626" stroke-width="2.8" marker-start="url(#arr-red)" marker-end="url(#arr-red)"/>',
        _txt(252, 152, '线偏振光', 12, '#dc2626', 'middle', True),
        _txt(252, 258, 'I₁ = ½ I₀', 13, '#dc2626', 'middle', True),

        # 检偏器 P2 (偏振方向旋转 θ)
        '<ellipse cx="322" cy="205" rx="18" ry="64" fill="#dcfce7" fill-opacity="0.7" stroke="#15803d" stroke-width="2.4"/>',
        '<line x1="308" y1="162" x2="336" y2="248" stroke="#15803d" stroke-width="2.6" stroke-dasharray="4,3"/>',
        _txt(322, 128, '检偏器 P₂ (转角 θ)', 13, '#15803d', 'middle', True),
        _txt(322, 286, '与 P₁ 夹角 θ', 12, '#15803d', 'middle'),
        _arrow(342, 205, 424, 205, '#15803d', 'arr-green', 2.4),

        # 出射光 I2 = I1 cos^2 θ
        '<line x1="382" y1="180" x2="404" y2="230" stroke="#15803d" stroke-width="2.6" marker-start="url(#arr-green)" marker-end="url(#arr-green)"/>',
        _txt(394, 156, '出射偏振光', 12, '#15803d', 'middle', True),
        _txt(394, 258, 'I₂ = I₁ cos²θ', 13, '#15803d', 'middle', True),

        _card(452, 82, 198, 266, '#f8fafc', '#cbd5e1'),
        _txt(551, 108, '偏振与横波性要点', 13, '#0f172a', 'middle', True),
        _txt(464, 138, '1. 物理意义：', 12, '#1d4ed8', 'start', True),
        _txt(464, 158, '   偏振证明光是横波', 12, '#334155'),
        _txt(464, 188, '2. 起偏半强法则：', 12, '#dc2626', 'start', True),
        _txt(464, 208, '   自然光过任何理想偏振片', 12, '#334155'),
        _txt(464, 226, '   后，光强均减半 I₁ = ½ I₀', 12, '#334155'),
        _txt(464, 256, '3. 马吕斯定律：', 12, '#15803d', 'start', True),
        _txt(464, 276, '   I₂ = I₁ cos²θ', 13, '#0f172a', 'start', True),
        _txt(464, 298, '   θ=0° 全透；θ=90° 消光', 12, '#334155'),
        _txt(464, 326, '4. 串联多片时逐片重置方向', 12, '#b45309', 'start', True),
    ]
    return _wrap_svg('PHY-OPT-0009', '自然光起偏半强法则与马吕斯定律偏振图解', '只允许沿透振方向分振动通过，多片串联需逐片投影', '\n'.join(parts))


# ---------------------------------------------------------------------------
# 四、近代物理 MOD (7)
# ---------------------------------------------------------------------------

def _draw_mod_0001():
    # 黑体辐射：普朗克曲线 (T1, T2) vs 经典瑞利-金斯曲线（紫外灾难）
    pts_t1, pts_t2, pts_rj = [], [], []
    # Planck-like shape: C / (lam^5 * (exp(a/(lam*T)) - 1))
    for i in range(4, 90):
        lam = i * 0.08
        x = 70 + lam * 48
        if x > 420:
            break
        try:
            y2 = 95.0 / ((lam ** 5) * (math.exp(3.4 / lam) - 1.0))
            y1 = 95.0 / ((lam ** 5) * (math.exp(4.3 / lam) - 1.0))
            yrj = 40.0 / (lam ** 4)
        except OverflowError:
            y2, y1, yrj = 0.0, 0.0, 300.0
        pts_t2.append((x, 315 - min(200, y2 * 26)))
        pts_t1.append((x, 315 - min(200, y1 * 26)))
        if yrj * 2.2 < 210:
            pts_rj.append((x, 315 - yrj * 2.2))

    parts = [
        _axes(70, 315, 360, 220, '波长 λ', '辐射能量密度 Mλ'),
        _poly(pts_rj, '#64748b', 2.0, '5,4'),
        _poly(pts_t2, '#dc2626', 2.8),
        _poly(pts_t1, '#1d4ed8', 2.6),
        _txt(122, 118, '经典曲线发散', 12, '#475569', 'start', True),
        _txt(122, 136, '（紫外灾难）', 12, '#475569'),
        _txt(210, 146, 'T₂ > T₁ (峰更高且短波左移)', 12, '#dc2626', 'start', True),
        _txt(220, 240, 'T₁ (低温实验曲线)', 12, '#1d4ed8', 'start', True),

        _card(448, 82, 202, 266, '#f8fafc', '#cbd5e1'),
        _txt(549, 108, '黑体辐射与能量子假说', 13, '#0f172a', 'middle', True),
        _txt(460, 138, '1. 两条黑体实验规律：', 12, '#dc2626', 'start', True),
        _txt(460, 158, '   • 温度 T↑，总辐射功率剧增', 12, '#334155'),
        _txt(460, 178, '   • 温度 T↑，峰值波长 λₘ 左移', 12, '#334155'),
        _txt(460, 208, '2. 经典理论失败：', 12, '#475569', 'start', True),
        _txt(460, 228, '   连续能量假设在短波区发散', 12, '#334155'),
        _txt(460, 258, '3. 普朗克能量子假设：', 12, '#1d4ed8', 'start', True),
        _txt(460, 278, '   能量只能一份份吸收或辐射：', 12, '#334155'),
        _txt(460, 300, '   ε = hν = hc / λ', 14, '#1d4ed8', 'start', True),
        _txt(460, 326, '   (h = 6.626×10⁻³⁴ J·s)', 12, '#475569'),
    ]
    return _wrap_svg('PHY-MOD-0001', '黑体辐射能量密度分布与普朗克能量子假说', '经典连续能量在短波端发散，量子化假设完美吻合实验曲线', '\n'.join(parts))


def _draw_mod_0004():
    # 康普顿散射光子撞电子 + 动量闭合矢量三角形
    parts = [
        _card(28, 78, 360, 274, '#f8fafc', '#cbd5e1'),
        _txt(208, 102, '光子与自由电子弹性碰撞图景', 13, '#1e3a8a', 'middle', True),
        # 入射光子波浪线
        '<path d="M 55 205 Q 67 195 79 205 T 103 205 T 127 205 T 151 205" fill="none" stroke="#1d4ed8" stroke-width="2.5"/>',
        _arrow(151, 205, 194, 205, '#1d4ed8', 'arr-blue', 2.4),
        _txt(115, 185, '入射光子 λ₀, hν₀', 12, '#1d4ed8', 'middle', True),
        # 电子靶
        '<circle cx="204" cy="205" r="8" fill="#15803d"/>',
        _txt(204, 228, '静止电子 e⁻', 12, '#15803d', 'middle', True),
        # 虚线参考水平方向
        '<line x1="204" y1="205" x2="365" y2="205" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="4,3"/>',
        # 散射光子 (向右上)
        '<path d="M 212 200 Q 222 185 236 186 T 264 170 T 292 154" fill="none" stroke="#dc2626" stroke-width="2.5"/>',
        _arrow(292, 154, 344, 126, '#dc2626', 'arr-red', 2.4),
        _txt(284, 128, '散射光子 λ\' > λ₀', 12, '#dc2626', 'middle', True),
        _txt(284, 145, '(hν\' < hν₀)', 12, '#dc2626', 'middle'),
        # 反冲电子 (向右下)
        _arrow(212, 211, 326, 286, '#15803d', 'arr-green', 2.6),
        _txt(302, 298, '反冲电子 pₑ, Eₖ', 12, '#15803d', 'middle', True),
        _txt(252, 196, 'θ', 12, '#dc2626', 'start', True),
        _txt(252, 224, 'φ', 12, '#15803d', 'start', True),
        _txt(208, 336, '散射后部分能量与动量转给电子 ⇒ λ\' 变长！', 12, '#0f172a', 'middle', True),

        _card(406, 78, 244, 274, '#f8fafc', '#cbd5e1'),
        _txt(528, 102, '动量守恒闭合矢量三角形', 13, '#0f172a', 'middle', True),
        # 矢量三角形 p0 = p' + pe
        _arrow(434, 185, 622, 185, '#1d4ed8', 'arr-blue', 2.8),
        _txt(528, 175, 'p₀ = h / λ₀', 12, '#1d4ed8', 'middle', True),
        _arrow(434, 185, 560, 124, '#dc2626', 'arr-red', 2.5),
        _txt(486, 146, 'p\' = h/λ\'', 12, '#dc2626', 'end', True),
        _arrow(560, 124, 622, 185, '#15803d', 'arr-green', 2.5),
        _txt(598, 148, 'pₑ', 12, '#15803d', 'start', True),
        _card(420, 218, 216, 120, '#ffffff', '#e2e8f0'),
        _txt(432, 240, '• 能量守恒：hν₀ = hν\' + Eₖₑ', 12, '#0f172a', 'start', True),
        _txt(432, 264, '• 动量守恒：p⃗₀ = p⃗\' + p⃗ₑ', 12, '#1d4ed8', 'start', True),
        _txt(432, 288, '• 核心意义：直接证明光子', 12, '#dc2626', 'start', True),
        _txt(432, 308, '  既有能量 ε=hν 又有动量', 12, '#334155'),
        _txt(432, 326, '  p = h / λ（粒子性铁证）', 12, '#dc2626'),
    ]
    return _wrap_svg('PHY-MOD-0004', '康普顿散射：光子与电子碰撞及动量矢量三角形', '光子既有能量又有动量 p = h/λ，碰撞后散射光波长变长', '\n'.join(parts))


def _draw_mod_0006():
    # α 粒子散射金箔：大多数直穿、少数大角偏转、极少数弹回
    cx, cy = 285, 215
    parts = [
        # 金箔原子空旷圆圈与中心极小金原子核
        f'<circle cx="{cx}" cy="{cy}" r="118" fill="#fef9c3" fill-opacity="0.35" stroke="#eab308" stroke-width="1.5" stroke-dasharray="5,4"/>',
        f'<circle cx="{cx}" cy="{cy}" r="11" fill="#dc2626" stroke="#991b1b" stroke-width="2"/>',
        _txt(cx, cy + 4, '+', 13, '#ffffff', 'middle', True),
        _txt(cx + 16, cy - 10, '金原子核 (+Ze)', 12, '#991b1b', 'start', True),
        # 大多数直线穿过
        _arrow(55, 118, 415, 118, '#1d4ed8', 'arr-blue', 2.0),
        _arrow(55, 146, 415, 146, '#1d4ed8', 'arr-blue', 2.0),
        _arrow(55, 286, 415, 286, '#1d4ed8', 'arr-blue', 2.0),
        _arrow(55, 314, 415, 314, '#1d4ed8', 'arr-blue', 2.0),
        # 少数较大角偏转（库仑斥力双曲线）
        '<path d="M 55 182 Q 245 182 365 112" fill="none" stroke="#0f766e" stroke-width="2.4" marker-end="url(#arr-teal)"/>',
        '<path d="M 55 248 Q 245 248 365 318" fill="none" stroke="#0f766e" stroke-width="2.4" marker-end="url(#arr-teal)"/>',
        # 极少数大角散射/几乎原路弹回
        '<path d="M 55 206 Q 238 206 244 198 Q 240 184 95 162" fill="none" stroke="#dc2626" stroke-width="2.6" marker-end="url(#arr-red)"/>',
        '<path d="M 55 215 L 252 215 Q 260 215 252 222 L 95 224" fill="none" stroke="#dc2626" stroke-width="2.4" marker-end="url(#arr-red)"/>',
        _txt(78, 106, '平行 α 粒子束 (+2e)', 12, '#1d4ed8', 'start', True),

        _card(448, 82, 202, 266, '#f8fafc', '#cbd5e1'),
        _txt(549, 108, '卢瑟福散射实验三现象', 13, '#0f172a', 'middle', True),
        _txt(460, 138, '1. 绝大多数直接穿过：', 12, '#1d4ed8', 'start', True),
        _txt(460, 158, '   ⇒ 原子内部绝大部分是空的', 12, '#334155'),
        _txt(460, 188, '2. 少数发生较大角度偏转：', 12, '#0f766e', 'start', True),
        _txt(460, 208, '   ⇒ 中心存在带正电的核斥力', 12, '#334155'),
        _txt(460, 238, '3. 极少数(>90°)甚至弹回：', 12, '#dc2626', 'start', True),
        _txt(460, 258, '   ⇒ 几乎全部质量与正电荷', 12, '#334155'),
        _txt(460, 276, '      集中在极小的原子核上', 12, '#334155'),
        _txt(460, 306, '最近距离处（原路弹回）：', 12, '#b45309', 'start', True),
        _txt(460, 326, 'v = 0，初动能全转为电势能', 12, '#b45309'),
    ]
    return _wrap_svg('PHY-MOD-0006', 'α 粒子散射金箔与原子的核式结构模型', '三类轨迹概率悬殊，直接否定了均匀带正电的“枣糕模型”', '\n'.join(parts))


def _draw_mod_0009():
    # α、β⁻、γ 三类射线进入向里磁场一分为三偏转径迹
    dots = []
    for gx in range(70, 415, 42):
        for gy in range(95, 290, 42):
            dots.append(f'  <text x="{gx}" y="{gy}" font-size="16" fill="#94a3b8" text-anchor="middle">×</text>')

    parts = [
        '<rect x="40" y="78" width="390" height="222" rx="8" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="5,4"/>',
        *dots,
        _txt(418, 98, '匀强磁场 B (向里)', 12, '#475569', 'end', True),
        # 铅盒放射源
        '<rect x="195" y="302" width="70" height="46" rx="4" fill="#475569" stroke="#1e293b" stroke-width="2"/>',
        '<rect x="220" y="302" width="20" height="20" fill="#ffffff"/>',
        _txt(230, 340, '放射源', 12, '#ffffff', 'middle', True),
        # γ 射线（直线）
        _arrow(230, 300, 230, 96, '#0f766e', 'arr-teal', 2.6),
        _txt(230, 88, 'γ (不带电)', 12, '#0f766e', 'middle', True),
        # α 射线 (+2e 向左偏，半径大)
        '<path d="M 230 300 Q 225 180 128 102" fill="none" stroke="#dc2626" stroke-width="2.8" marker-end="url(#arr-red)"/>',
        _txt(116, 94, 'α (+2e, 半径大)', 12, '#dc2626', 'middle', True),
        # β⁻ 射线 (-e 向右偏，半径很小)
        '<path d="M 230 300 Q 242 215 348 195" fill="none" stroke="#1d4ed8" stroke-width="2.8" marker-end="url(#arr-blue)"/>',
        _txt(360, 185, 'β⁻ (-e, 半径极小)', 12, '#1d4ed8', 'middle', True),

        _card(448, 82, 202, 266, '#f8fafc', '#cbd5e1'),
        _txt(549, 108, '三类天然放射线核心对比', 13, '#0f172a', 'middle', True),
        _txt(460, 138, '• α 射线 (⁴₂He 核流)：', 12, '#dc2626', 'start', True),
        _txt(460, 158, '  电离最强、穿透最弱（纸挡）', 12, '#334155'),
        _txt(460, 186, '• β⁻ 射线 (⁰₋₁e 电子流)：', 12, '#1d4ed8', 'start', True),
        _txt(460, 206, '  来自中子 n→p+e⁻+ν̄，铝板挡', 12, '#334155'),
        _txt(460, 234, '• γ 射线 (高能光子流)：', 12, '#0f766e', 'start', True),
        _txt(460, 254, '  穿透最强、电离最弱（铅挡）', 12, '#334155'),
        _txt(460, 286, '磁场偏转：r = mv / (qB)', 12, '#b45309', 'start', True),
        _txt(460, 306, '左手定则判方向（负电四指', 12, '#334155'),
        _txt(460, 326, '指向运动反方向）', 12, '#334155'),
    ]
    return _wrap_svg('PHY-MOD-0009', 'α、β⁻、γ 三类放射线在匀强磁场中的偏转对比', '电荷正负决定左右偏转方向，荷质比与速率决定半径大小', '\n'.join(parts))


def _draw_mod_0012():
    # 比结合能曲线：轻核聚变 & 重核裂变向 Fe-56 峰靠拢
    # A from 2 to 240 -> x = 70 + A * 1.5
    pts_data = [
        (2, 1.1), (4, 7.07), (6, 5.33), (12, 7.68), (16, 7.98),
        (28, 8.45), (40, 8.55), (56, 8.79), (84, 8.65), (120, 8.51),
        (160, 8.20), (200, 7.87), (235, 7.59),
    ]
    pts = [(70 + a * 1.5, 315 - e * 22) for a, e in pts_data]

    parts = [
        _axes(70, 315, 385, 220, '质量数 A', '比结合能 (MeV)'),
        _poly(pts, '#1d4ed8', 2.8),
        # 标注典型核素
        f'<circle cx="{70+4*1.5}" cy="{315-7.07*22:.1f}" r="4" fill="#dc2626"/>',
        _txt(70 + 4*1.5 + 8, 315 - 7.07*22 - 4, '⁴He (突峰)', 12, '#dc2626', 'start', True),
        f'<circle cx="{70+56*1.5}" cy="{315-8.79*22:.1f}" r="5" fill="#15803d"/>',
        _txt(70 + 56*1.5, 315 - 8.79*22 - 12, '⁵⁶Fe (最高峰 8.8 MeV，最稳定)', 12, '#15803d', 'middle', True),
        f'<circle cx="{70+235*1.5}" cy="{315-7.59*22:.1f}" r="4.5" fill="#b45309"/>',
        _txt(70 + 235*1.5, 315 - 7.59*22 - 12, '²³⁵U', 12, '#b45309', 'middle', True),
        # 聚变与裂变箭头
        _arrow(82, 260, 140, 152, '#dc2626', 'arr-red', 2.2),
        _txt(90, 200, '轻核聚变', 12, '#dc2626', 'start', True),
        _arrow(390, 175, 240, 146, '#b45309', 'arr-amber', 2.2),
        _txt(335, 192, '重核裂变', 12, '#b45309', 'middle', True),

        _card(466, 82, 184, 266, '#f8fafc', '#cbd5e1'),
        _txt(558, 108, '核反应放能统一判据', 13, '#0f172a', 'middle', True),
        _txt(478, 138, '1. 稳定性看比结合能：', 12, '#15803d', 'start', True),
        _txt(478, 158, '   比结合能越大，核子绑定', 12, '#334155'),
        _txt(478, 176, '   越紧，原子核越稳定', 12, '#334155'),
        _txt(478, 206, '2. 为什么都能释放核能？', 12, '#dc2626', 'start', True),
        _txt(478, 226, '   聚变与裂变都使产物核向', 12, '#334155'),
        _txt(478, 244, '   中等核峰顶靠拢 ⇒', 12, '#334155'),
        _txt(478, 266, '   总比结合能增加、', 12, '#1d4ed8', 'start', True),
        _txt(478, 284, '   总质量亏损 Δm > 0', 12, '#1d4ed8', 'start', True),
        _txt(478, 318, '3. ΔE = Δm·c² = ΣE_B末 - ΣE_B初', 12, '#b45309', 'start', True),
    ]
    return _wrap_svg('PHY-MOD-0012', '核子平均比结合能曲线与聚变裂变放能机制', '无论轻核聚变还是重核裂变，产物比结合能都增大从而释放核能', '\n'.join(parts))


def _draw_mod_0013():
    # 慢中子轰击 U-235 链式核裂变反应示意
    parts = [
        # 入射慢中子
        '<circle cx="52" cy="215" r="7" fill="#475569"/>',
        _txt(52, 198, '慢中子 n', 12, '#334155', 'middle', True),
        _arrow(62, 215, 114, 215, '#334155', 'arr-ink', 2.4),
        # 第1代 U-235
        '<circle cx="144" cy="215" r="24" fill="#fef3c7" stroke="#d97706" stroke-width="2.5"/>',
        _txt(144, 220, '²³⁵U', 13, '#92400e', 'middle', True),
        # 裂变产物1
        _arrow(168, 202, 232, 148, '#dc2626', 'arr-red', 2.2),
        '<circle cx="252" cy="136" r="18" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>',
        _txt(252, 141, '¹⁴¹Ba', 12, '#991b1b', 'middle', True),
        _arrow(168, 228, 232, 282, '#1d4ed8', 'arr-blue', 2.2),
        '<circle cx="252" cy="294" r="16" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>',
        _txt(252, 299, '⁹²Kr', 12, '#1e3a8a', 'middle', True),
        # 释放 3 个中子触发第 2 代
        _arrow(172, 212, 280, 186, '#334155', 'arr-ink', 2.0),
        '<circle cx="290" cy="184" r="6" fill="#475569"/>',
        _arrow(172, 218, 280, 244, '#334155', 'arr-ink', 2.0),
        '<circle cx="290" cy="246" r="6" fill="#475569"/>',
        # 第2代两个 U-235
        '<circle cx="332" cy="176" r="18" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>',
        _txt(332, 181, '²³⁵U', 12, '#92400e', 'middle', True),
        '<circle cx="332" cy="254" r="18" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>',
        _txt(332, 259, '²³⁵U', 12, '#92400e', 'middle', True),
        # 第2代裂变辐射发散
        _arrow(352, 170, 412, 146, '#dc2626', 'arr-red', 1.8),
        _arrow(352, 182, 412, 198, '#334155', 'arr-ink', 1.8),
        _arrow(352, 248, 412, 232, '#334155', 'arr-ink', 1.8),
        _arrow(352, 260, 412, 284, '#1d4ed8', 'arr-blue', 1.8),
        _txt(418, 218, '…', 16, '#dc2626', 'start', True),
        # 核反应堆关键器件标注
        _card(36, 326, 400, 32, '#eff6ff', '#bfdbfe'),
        _txt(236, 346, '²³⁵₉₂U + ¹₀n → ¹⁴¹₅₆Ba + ⁹²₃₆Kr + 3 ¹₀n + ΔE', 12.5, '#1e3a8a', 'middle', True),

        _card(452, 82, 198, 266, '#f8fafc', '#cbd5e1'),
        _txt(551, 108, '受控链式裂变关键条件', 13, '#0f172a', 'middle', True),
        _txt(464, 138, '1. 必须用慢中子轰击：', 12, '#b45309', 'start', True),
        _txt(464, 158, '   反应堆用“减速剂”(重水/', 12, '#334155'),
        _txt(464, 176, '   石墨)慢化裂变产生的快中子', 12, '#334155'),
        _txt(464, 206, '2. 控制棒（镉棒）：', 12, '#1d4ed8', 'start', True),
        _txt(464, 226, '   吸收多余中子以控制反应速率', 12, '#334155'),
        _txt(464, 256, '3. 临界体积：', 12, '#dc2626', 'start', True),
        _txt(464, 276, '   铀块大于临界体积才能维持', 12, '#334155'),
        _txt(464, 294, '   链式反应（防止中子逃逸）', 12, '#334155'),
        _txt(464, 326, '注：聚变需极高温克服库仑斥力', 12, '#0f766e', 'start', True),
    ]
    return _wrap_svg('PHY-MOD-0013', '慢中子轰击铀 235 链式核裂变反应示意图', '每次裂变平均放出 2~3 个中子触发级联反应，需减速与控制', '\n'.join(parts))


def _draw_mod_0016():
    # 星系光谱吸收线向红端移动（宇宙红移与哈勃定律）
    parts = [
        _txt(42, 92, '波长轴：紫短波 (400 nm) ─────────────────────────► 红长波 (700 nm)', 12, '#475569', 'start', True),
        # 光谱渐变背景条
        '<defs><linearGradient id="spec-grad" x1="0" y1="0" x2="1" y2="0">'
        '<stop offset="0%" stop-color="#8b5cf6"/><stop offset="25%" stop-color="#3b82f6"/>'
        '<stop offset="50%" stop-color="#22c55e"/><stop offset="75%" stop-color="#eab308"/>'
        '<stop offset="100%" stop-color="#ef4444"/></linearGradient></defs>',

        _txt(42, 128, '① 实验室静止基准光源吸收线（λ₀）：', 12.5, '#0f172a', 'start', True),
        '<rect x="42" y="138" width="380" height="28" rx="4" fill="url(#spec-grad)" stroke="#334155" stroke-width="1.2"/>',
        '<rect x="115" y="138" width="5" height="28" fill="#0f172a"/>',
        '<rect x="195" y="138" width="5" height="28" fill="#0f172a"/>',
        '<rect x="275" y="138" width="5" height="28" fill="#0f172a"/>',

        _txt(42, 196, '② 较近星系光谱（轻度红移 Δλ₁）：', 12.5, '#1d4ed8', 'start', True),
        '<rect x="42" y="206" width="380" height="28" rx="4" fill="url(#spec-grad)" stroke="#334155" stroke-width="1.2"/>',
        '<rect x="140" y="206" width="5" height="28" fill="#0f172a"/>',
        '<rect x="220" y="206" width="5" height="28" fill="#0f172a"/>',
        '<rect x="300" y="206" width="5" height="28" fill="#0f172a"/>',
        _arrow(197, 174, 222, 200, '#1d4ed8', 'arr-blue', 1.8),

        _txt(42, 264, '③ 遥远星系光谱（显著红移 Δλ₂ > Δλ₁）：', 12.5, '#dc2626', 'start', True),
        '<rect x="42" y="274" width="380" height="28" rx="4" fill="url(#spec-grad)" stroke="#334155" stroke-width="1.2"/>',
        '<rect x="180" y="274" width="5" height="28" fill="#0f172a"/>',
        '<rect x="260" y="274" width="5" height="28" fill="#0f172a"/>',
        '<rect x="340" y="274" width="5" height="28" fill="#0f172a"/>',
        _arrow(222, 242, 262, 268, '#dc2626', 'arr-red', 1.8),
        _txt(232, 332, '谱线间隔特征比例相同，但整体向红端（长波）平移！', 12, '#dc2626', 'middle', True),

        _card(448, 82, 202, 266, '#f8fafc', '#cbd5e1'),
        _txt(549, 108, '宇宙红移与哈勃定律', 13, '#0f172a', 'middle', True),
        _txt(460, 138, '1. 红移量定义：', 12, '#dc2626', 'start', True),
        _txt(460, 158, '   z = (λ测 - λ₀) / λ₀ > 0', 12, '#0f172a', 'start', True),
        _txt(460, 188, '2. 哈勃定律（低红移近似）：', 12, '#1d4ed8', 'start', True),
        _txt(460, 208, '   v = H₀ · d（v=cz）', 13, '#1d4ed8', 'start', True),
        _txt(460, 228, '   星系距地球越远，退行速度越大', 12, '#334155'),
        _txt(460, 258, '3. 物理本质：', 12, '#15803d', 'start', True),
        _txt(460, 278, '   空间本身在膨胀拉长光波，', 12, '#334155'),
        _txt(460, 298, '   与微波背景辐射共同支持', 12, '#334155'),
        _txt(460, 318, '   热大爆炸宇宙模型', 12, '#b45309', 'start', True),
    ]
    return _wrap_svg('PHY-MOD-0016', '星系光谱吸收线红移与哈勃膨胀规律对照', '元素特征谱线间距比例不变，但波长整体向红端移动', '\n'.join(parts))


# ---------------------------------------------------------------------------
# 五、高中物理实验 EXP (19)
# ---------------------------------------------------------------------------

def _draw_exp_0001():
    # 随机误差（离散散布）vs 系统误差（整体偏靶心）
    parts = [
        _card(28, 78, 300, 274, '#f8fafc', '#cbd5e1'),
        _txt(178, 102, '随机误差（偶然误差）', 14, '#1d4ed8', 'middle', True),
        '<circle cx="178" cy="196" r="76" fill="#ffffff" stroke="#94a3b8" stroke-width="1.5"/>',
        '<circle cx="178" cy="196" r="48" fill="none" stroke="#cbd5e1" stroke-width="1.5"/>',
        '<circle cx="178" cy="196" r="20" fill="#dbeafe" stroke="#60a5fa" stroke-width="1.5"/>',
        '<line x1="172" y1="196" x2="184" y2="196" stroke="#dc2626" stroke-width="2"/>',
        '<line x1="178" y1="190" x2="178" y2="202" stroke="#dc2626" stroke-width="2"/>',
        # 围绕中心对称离散点
        '<circle cx="152" cy="176" r="4" fill="#1d4ed8"/><circle cx="204" cy="172" r="4" fill="#1d4ed8"/>',
        '<circle cx="164" cy="222" r="4" fill="#1d4ed8"/><circle cx="196" cy="214" r="4" fill="#1d4ed8"/>',
        '<circle cx="138" cy="202" r="4" fill="#1d4ed8"/><circle cx="216" cy="192" r="4" fill="#1d4ed8"/>',
        '<circle cx="180" cy="156" r="4" fill="#1d4ed8"/><circle cx="176" cy="236" r="4" fill="#1d4ed8"/>',
        _txt(178, 294, '特点：围绕真值对称、或大或小分布', 12, '#0f172a', 'middle', True),
        _txt(178, 316, '减小途径：多次测量求平均值（或作图拟合）', 12, '#15803d', 'middle', True),
        _txt(178, 336, '来源：读数估读随机波动、环境微扰', 12, '#475569', 'middle'),

        _card(352, 78, 300, 274, '#f8fafc', '#cbd5e1'),
        _txt(502, 102, '系统误差', 14, '#dc2626', 'middle', True),
        '<circle cx="502" cy="196" r="76" fill="#ffffff" stroke="#94a3b8" stroke-width="1.5"/>',
        '<circle cx="502" cy="196" r="48" fill="none" stroke="#cbd5e1" stroke-width="1.5"/>',
        '<circle cx="502" cy="196" r="20" fill="#fee2e2" stroke="#fca5a5" stroke-width="1.5"/>',
        '<line x1="496" y1="196" x2="508" y2="196" stroke="#dc2626" stroke-width="2"/>',
        '<line x1="502" y1="190" x2="502" y2="202" stroke="#dc2626" stroke-width="2"/>',
        # 集中但整体偏离靶心 (右上角)
        '<circle cx="542" cy="154" r="4" fill="#b45309"/><circle cx="548" cy="160" r="4" fill="#b45309"/>',
        '<circle cx="536" cy="162" r="4" fill="#b45309"/><circle cx="552" cy="152" r="4" fill="#b45309"/>',
        '<circle cx="545" cy="166" r="4" fill="#b45309"/><circle cx="538" cy="150" r="4" fill="#b45309"/>',
        _arrow(506, 192, 536, 164, '#dc2626', 'arr-red', 1.8),
        _txt(502, 294, '特点：测量值单向偏大或偏小，平均消不掉！', 12, '#dc2626', 'middle', True),
        _txt(502, 316, '减小途径：校准零点、改进原理（如外接改内接）', 12, '#1d4ed8', 'middle', True),
        _txt(502, 336, '来源：仪器零误差、电表内阻分压/分流', 12, '#475569', 'middle'),
    ]
    return _wrap_svg('PHY-EXP-0001', '随机误差与系统误差靶心对照图', '多次求平均只能减小随机误差，消除系统误差必须校准或修正原理', '\n'.join(parts))


def _draw_exp_0002():
    # 游标卡尺 20 分度放大读数图：主尺 23 mm + 游标第 12 格对齐 * 0.05 = 23.60 mm
    parts = [
        _txt(340, 92, '20 分度游标卡尺放大读数示例（精度 0.05 mm）', 13.5, '#0f172a', 'middle', True),
        # 主尺条带 y=108..162, 1 mm = 18 px, 从 20 mm (x=80) 到 50 mm (x=620)
        '<rect x="44" y="108" width="592" height="54" fill="#f1f5f9" stroke="#334155" stroke-width="2"/>',
        _txt(54, 128, '主尺', 12, '#1e3a8a', 'start', True),
    ]
    for mm in range(20, 51):
        x = 80 + (mm - 20) * 18
        h = 22 if mm % 10 == 0 else (16 if mm % 5 == 0 else 11)
        parts.append(f'  <line x1="{x}" y1="162" x2="{x}" y2="{162 - h}" stroke="#1e293b" stroke-width="1.5"/>')
        if mm % 10 == 0:
            parts.append(f'  <text x="{x}" y="132" text-anchor="middle" font-size="12" fill="#0f172a" font-weight="bold">{mm // 10} cm</text>')

    # 游标尺条带 y=162..216, 游标 0 刻线在 23.60 mm => x0 = 80 + 3.60 * 18 = 144.8
    # 20 分度总长 19 mm -> 每格 0.95 mm = 17.1 px
    x0 = 80 + 3.60 * 18
    parts.append('<rect x="130" y="162" width="375" height="54" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>')
    parts.append(_txt(478, 198, '游标尺', 12, '#1d4ed8', 'middle', True))
    for i in range(21):
        vx = x0 + i * 17.1
        h = 20 if i % 5 == 0 else 12
        col = '#dc2626' if i in (0, 12) else '#1d4ed8'
        w = 2.4 if i in (0, 12) else 1.4
        parts.append(f'  <line x1="{vx:.1f}" y1="162" x2="{vx:.1f}" y2="{162 + h}" stroke="{col}" stroke-width="{w}"/>')
        if i % 5 == 0 or i == 12:
            parts.append(f'  <text x="{vx:.1f}" y="200" text-anchor="middle" font-size="12" fill="{col}" font-weight="bold">{i}</text>')

    # 高亮 0 刻线左侧主尺 23 mm 与第 12 刻线对齐 (vx = 144.8 + 12*17.1 = 350.0 = 80 + 15*18 = 35mm 主尺!)
    x_23 = 80 + 3 * 18  # 134
    x_align = 80 + 15 * 18  # 350
    parts.extend([
        _arrow(x_23, 252, x_23, 218, '#0f766e', 'arr-teal', 2.0),
        _txt(x_23, 268, '0 刻线左侧主尺读数 = 23 mm', 12, '#0f766e', 'middle', True),
        '<line x1="350" y1="112" x2="350" y2="218" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="4,3"/>',
        _arrow(350, 252, 350, 218, '#dc2626', 'arr-red', 2.0),
        _txt(350, 268, '第 12 条刻线与主尺对齐！', 12, '#dc2626', 'middle', True),

        _card(36, 286, 608, 68, '#eff6ff', '#bfdbfe'),
        _txt(52, 310, '读数 = 主尺整毫米数 + 对齐格数 × 精度 = 23 mm + 12 × 0.05 mm = 23.60 mm', 13, '#1e3a8a', 'start', True),
        _txt(52, 336, '三大核心规范：① 游标卡尺一律不估读！ ② 10/20/50 分度末位有效数字分别保留 1/2/2 位小数（mm）③ 注意读主尺零刻度线左侧整刻度。', 12, '#334155'),
    ])
    return _wrap_svg('PHY-EXP-0002', '游标卡尺主尺与游标尺对齐刻线放大读数图', '差值放大原理：20 分度精度 0.05 mm，读数不估读', '\n'.join(parts))


def _draw_exp_0003():
    # 螺旋测微器：固定刻度 4.5 mm 露出 + 可动套筒 26.5 -> 4.765 mm（必须估读）
    parts = [
        _txt(340, 92, '螺旋测微器（千分尺）半毫米刻线与套筒估读图解', 13.5, '#0f172a', 'middle', True),
        # 固定套筒 (x=68..285, y=135..235)
        '<rect x="68" y="135" width="217" height="100" fill="#f1f5f9" stroke="#334155" stroke-width="2"/>',
        # 基准线 y=185
        '<line x1="84" y1="185" x2="285" y2="185" stroke="#dc2626" stroke-width="2"/>',
        _txt(84, 128, '固定刻度（主尺）', 12, '#334155', 'start', True),
    ]
    # 固定刻度：1 mm = 38 px，从 0 (x=100) 到 4.5 mm (x=271)
    for mm in range(0, 5):
        x = 100 + mm * 38
        parts.append(f'  <line x1="{x}" y1="185" x2="{x}" y2="160" stroke="#1e293b" stroke-width="2"/>')
        parts.append(f'  <text x="{x}" y="154" text-anchor="middle" font-size="12" fill="#0f172a" font-weight="bold">{mm}</text>')
        hx = x + 19
        if hx <= 278:
            parts.append(f'  <line x1="{hx}" y1="185" x2="{hx}" y2="210" stroke="#0f766e" stroke-width="2"/>')
            if mm == 4:
                parts.append(_txt(hx, 226, '4.5mm已露', 12, '#0f766e', 'middle', True))

    # 可动套筒 (x=285..430, y=112..258)
    parts.append('<rect x="285" y="112" width="145" height="146" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2.2"/>')
    parts.append(_txt(392, 128, '可动刻度(50分度)', 12, '#1d4ed8', 'middle', True))
    # 基准线 y=185 对准 26.5 (25 在 y=200, 30 在 y=150, 每小格 10px)
    for val in range(21, 33):
        vy = 185 - (val - 26.5) * 10
        w = 24 if val % 5 == 0 else 14
        parts.append(f'  <line x1="285" y1="{vy:.1f}" x2="{285 + w}" y2="{vy:.1f}" stroke="#1d4ed8" stroke-width="1.6"/>')
        if val % 5 == 0:
            parts.append(f'  <text x="320" y="{vy + 4:.1f}" font-size="12" fill="#1e3a8a" font-weight="bold">{val}</text>')

    parts.extend([
        _arrow(271, 260, 271, 232, '#0f766e', 'arr-teal', 2.0),
        _txt(245, 275, '半毫米刻线已露出(4.5mm)', 12, '#0f766e', 'middle', True),
        _arrow(360, 185, 315, 185, '#dc2626', 'arr-red', 2.0),
        _txt(364, 189, '估读 26.5', 12, '#dc2626', 'start', True),

        _card(452, 112, 198, 148, '#f8fafc', '#cbd5e1'),
        _txt(551, 136, '计算步骤与防错提醒', 13, '#0f172a', 'middle', True),
        _txt(464, 162, '固定刻度 = 4.5 mm', 12, '#0f766e', 'start', True),
        _txt(464, 184, '可动刻度 = 26.5 × 0.01 mm', 12, '#1d4ed8', 'start', True),
        _txt(464, 206, '读数 = 4.765 mm', 13, '#dc2626', 'start', True),
        _txt(464, 232, '（必须估读到千分位！', 12, '#b45309', 'start', True),
        _txt(464, 250, '  且别漏加半毫米 0.5）', 12, '#b45309'),

        _card(36, 294, 608, 58, '#eff6ff', '#bfdbfe'),
        _txt(52, 318, '螺旋放大原理：螺距 0.5 mm ÷ 50 格 = 0.01 mm（每格百分之一毫米）', 12.5, '#1e3a8a', 'start', True),
        _txt(52, 340, '校零注意：若存在零误差 δ₀，真实值 = 测量读数 - 零误差（含正负号）。', 12, '#334155'),
    ])
    return _wrap_svg('PHY-EXP-0003', '螺旋测微器半毫米刻线与可动套筒估读图解', '分度值 0.01 mm，读数必须估读到 0.001 mm（千分位）', '\n'.join(parts))


def _draw_exp_0004():
    # 纸带六段逐差法 + 光电门挡光片测速
    parts = [
        _card(28, 76, 624, 144, '#f8fafc', '#cbd5e1'),
        _txt(44, 98, '① 纸带六段逐差法（充分利用全部数据，对消偶然误差）', 13, '#1e3a8a', 'start', True),
        '<rect x="52" y="122" width="576" height="34" fill="#ffffff" stroke="#334155" stroke-width="1.8"/>',
    ]
    xs = [76, 130, 194, 268, 352, 446, 550]
    for idx, x in enumerate(xs):
        parts.append(f'  <circle cx="{x}" cy="139" r="3.5" fill="#dc2626"/>')
        parts.append(f'  <text x="{x}" y="117" text-anchor="middle" font-size="12" fill="#0f172a" font-weight="bold">{idx}</text>')
        if idx < 6:
            mx = (x + xs[idx + 1]) / 2
            parts.append(f'  <text x="{mx:.1f}" y="143" text-anchor="middle" font-size="12" fill="#1d4ed8" font-weight="bold">x{idx+1}</text>')

    parts.extend([
        '<path d="M 76 164 L 76 174 L 268 174 L 268 164" fill="none" stroke="#1d4ed8" stroke-width="1.6"/>',
        _txt(172, 190, '前半段和 (x₁+x₂+x₃)', 12, '#1d4ed8', 'middle', True),
        '<path d="M 268 164 L 268 174 L 550 174 L 550 164" fill="none" stroke="#dc2626" stroke-width="1.6"/>',
        _txt(409, 190, '后半段和 (x₄+x₅+x₆)', 12, '#dc2626', 'middle', True),
        _txt(340, 210, 'a = [(x₄+x₅+x₆) - (x₁+x₂+x₃)] / (9T²)，瞬时速度 vₙ = (xₙ + xₙ₊₁) / (2T)', 12, '#0f172a', 'middle', True),

        _card(28, 232, 624, 124, '#f8fafc', '#cbd5e1'),
        _txt(44, 256, '② 光电门测瞬时速度（窄挡光片近似平均速度）', 13, '#0f766e', 'start', True),
        # 导轨与滑块+挡光片
        '<line x1="56" y1="322" x2="365" y2="322" stroke="#334155" stroke-width="3"/>',
        '<rect x="145" y="290" width="76" height="30" rx="4" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>',
        _txt(183, 309, '滑块', 12, '#1e3a8a', 'middle', True),
        '<rect x="178" y="266" width="12" height="24" fill="#0f172a"/>',
        _txt(184, 260, '挡光片 d', 12, '#dc2626', 'middle', True),
        # U型光电门
        '<path d="M 255 264 L 255 322 M 255 272 L 295 272 L 295 314 L 255 314" fill="none" stroke="#0f766e" stroke-width="3"/>',
        '<line x1="255" y1="278" x2="295" y2="278" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="3,2"/>',
        _arrow(224, 305, 250, 305, '#1d4ed8', 'arr-blue', 2.0),
        _card(386, 266, 250, 74, '#ffffff', '#99f6e4'),
        _txt(400, 290, '• 瞬时速度近似：v ≈ d / Δt', 12.5, '#0f766e', 'start', True),
        _txt(400, 312, '• 挡光片宽度 d 越窄越接近瞬时速度', 12, '#334155'),
        _txt(400, 332, '• 加速度：a = (v₂² - v₁²) / (2L)', 12, '#1d4ed8'),
    ])
    return _wrap_svg('PHY-EXP-0004', '纸带六段逐差法与光电门测速原理', '逐差法消除中间点抵消缺陷；窄挡光片 d/Δt 逼近瞬时速度', '\n'.join(parts))


def _draw_exp_0005():
    # 铁架台悬挂弹簧与 F-L / F-x 线性及超弹性限度弯曲图
    parts = [
        _card(28, 78, 250, 274, '#f8fafc', '#cbd5e1'),
        _txt(153, 102, '铁架台悬挂弹簧实验装置', 13, '#1e3a8a', 'middle', True),
        # 铁架台底座与立柱、横杆
        '<rect x="52" y="324" width="120" height="10" fill="#475569"/>',
        '<rect x="74" y="122" width="8" height="202" fill="#475569"/>',
        '<rect x="74" y="122" width="118" height="7" fill="#475569"/>',
        # 刻度尺
        '<rect x="108" y="132" width="18" height="186" fill="#fef3c7" stroke="#b45309" stroke-width="1.4"/>',
        _txt(117, 306, '尺', 12, '#b45309', 'middle', True),
        # 弹簧
        '<polyline points="164,129 164,146 154,154 174,162 154,170 174,178 154,186 174,194 154,202 164,210 164,230" fill="none" stroke="#1d4ed8" stroke-width="2.2"/>',
        # 指针指向刻度尺
        '<line x1="164" y1="226" x2="128" y2="226" stroke="#dc2626" stroke-width="1.8" marker-end="url(#arr-red)"/>',
        # 钩码
        '<rect x="148" y="232" width="32" height="24" rx="3" fill="#94a3b8" stroke="#334155" stroke-width="1.8"/>',
        '<rect x="148" y="258" width="32" height="24" rx="3" fill="#94a3b8" stroke="#334155" stroke-width="1.8"/>',
        _txt(224, 258, '钩码 nmg', 12, '#334155', 'middle', True),
        _txt(153, 344, '总长 L，形变量 x = L - L₀', 12, '#1d4ed8', 'middle', True),

        # 右侧 F-L 图像（含超弹性限度弯曲）
        _axes(340, 315, 290, 210, '弹簧总长 L', '拉力 F'),
        # 线性部分从 L0 (x=405, y=315) 到 (555, 165)
        '<line x1="405" y1="315" x2="555" y2="165" stroke="#1d4ed8" stroke-width="2.8"/>',
        # 超弹性限度弯曲
        '<path d="M 555 165 Q 588 148 615 142" fill="none" stroke="#dc2626" stroke-width="2.6" stroke-dasharray="5,3"/>',
        '<circle cx="405" cy="315" r="4.5" fill="#0f766e"/>',
        _txt(405, 333, 'L₀ (横截距 = 原长)', 12, '#0f766e', 'middle', True),
        '<circle cx="555" cy="165" r="4" fill="#dc2626"/>',
        _txt(548, 128, '超弹性限度后发生弯曲！', 12, '#dc2626', 'middle', True),
        _txt(445, 224, '斜率 k = ΔF / ΔL', 12.5, '#1d4ed8', 'start', True),
        _txt(445, 246, '若绘 F-x 图像则过原点', 12, '#475569'),
        _txt(445, 268, '注意：竖直挂弹簧自带自重截距', 12, '#b45309'),
    ]
    return _wrap_svg('PHY-EXP-0005', '探究弹力与弹簧形变量关系装置及 F-L 图像', '区分总长 L 与形变量 x = L - L₀，直线斜率即劲度系数 k', '\n'.join(parts))


def _draw_exp_0007():
    # 垫高木板平衡阻力装置与小车-悬码系统
    parts = [
        # 垫高斜面木板 (右端垫木块在 x=380..440) -> 从左 (70, 290) 斜向上到 (465, 220)
        '<line x1="42" y1="292" x2="620" y2="292" stroke="#334155" stroke-width="2.5"/>',
        '<rect x="375" y="236" width="54" height="56" fill="#fde68a" stroke="#b45309" stroke-width="2"/>',
        _txt(402, 268, '垫块', 12, '#92400e', 'middle', True),
        '<polygon points="70,290 465,220 465,235 70,305" fill="#cbd5e1" stroke="#334155" stroke-width="2" transform="translate(0,-15)"/>',
        # 细算水平倾斜面上的坐标：角 atan(70/395) ~ 10 deg
        '<g transform="translate(240,244) rotate(-10)">',
        '  <rect x="-36" y="-34" width="72" height="28" rx="4" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>',
        '  <circle cx="-22" cy="-5" r="5" fill="#334155"/><circle cx="22" cy="-5" r="5" fill="#334155"/>',
        '  <text x="0" y="-15" text-anchor="middle" font-size="12" fill="#1e3a8a" font-weight="bold">小车 M</text>',
        '</g>',
        # 纸带与打点计时器在右端斜板上
        '<rect x="405" y="192" width="38" height="24" fill="#e2e8f0" stroke="#334155" stroke-width="1.8" transform="rotate(-10 424 204)"/>',
        _txt(425, 180, '打点计时器', 12, '#334155', 'middle', True),
        '<line x1="276" y1="224" x2="408" y2="200" stroke="#64748b" stroke-width="2" stroke-dasharray="4,2"/>',
        # 左端定滑轮与悬码 m
        '<circle cx="72" cy="264" r="11" fill="#e2e8f0" stroke="#334155" stroke-width="2"/>',
        '<line x1="205" y1="238" x2="72" y2="254" stroke="#1e293b" stroke-width="1.8"/>',
        '<line x1="61" y1="264" x2="61" y2="318" stroke="#1e293b" stroke-width="1.8"/>',
        '<rect x="46" y="318" width="30" height="26" rx="3" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>',
        _txt(61, 336, 'm', 12, '#991b1b', 'middle', True),

        _card(452, 82, 198, 200, '#f8fafc', '#cbd5e1'),
        _txt(551, 108, '平衡阻力三大实操要点', 13, '#0f172a', 'middle', True),
        _txt(464, 138, '1. 平衡操作（关键）：', 12, '#dc2626', 'start', True),
        _txt(464, 158, '   取下悬码，轻推小车拖纸带', 12, '#334155'),
        _txt(464, 176, '   若点迹间距均匀则已平衡', 12, '#15803d', 'start', True),
        _txt(464, 204, '2. 改 M 时无需重新平衡阻力', 12, '#1d4ed8', 'start', True),
        _txt(464, 232, '3. 若无力传感器：', 12, '#b45309', 'start', True),
        _txt(464, 252, '   须满足 m ≪ M，才能近似', 12, '#334155'),
        _txt(464, 270, '   认为拉力 F ≈ mg', 12, '#334155'),

        _txt(260, 128, '垫高木板平衡阻力 (mg sinθ = f)', 13, '#0f766e', 'middle', True),
        _txt(260, 148, '（探究 a-1/M 用倒数坐标化直为线）', 12, '#475569', 'middle'),
    ]
    return _wrap_svg('PHY-EXP-0007', '探究加速度与力、质量的关系实验装置图', '平衡阻力时必须连着纸带但不挂槽码，检验点迹是否均匀', '\n'.join(parts))


def _draw_exp_0008():
    # 橡皮筋做功纸带匀速段点迹取法与 W-v² 线性检验图
    parts = [
        _card(28, 78, 360, 274, '#f8fafc', '#cbd5e1'),
        _txt(208, 102, '橡皮筋做功倍增与纸带“匀速段”取点', 13, '#1e3a8a', 'middle', True),
        # 橡皮筋与小车
        '<line x1="48" y1="168" x2="365" y2="168" stroke="#334155" stroke-width="2.5"/>',
        '<circle cx="72" cy="148" r="4" fill="#334155"/><circle cx="72" cy="158" r="4" fill="#334155"/>',
        '<line x1="72" y1="148" x2="145" y2="148" stroke="#dc2626" stroke-width="2.2"/>',
        '<line x1="72" y1="158" x2="145" y2="158" stroke="#dc2626" stroke-width="2.2"/>',
        '<rect x="145" y="138" width="54" height="28" rx="4" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>',
        _txt(172, 156, '小车', 12, '#1e3a8a', 'middle', True),
        _txt(228, 152, '相同橡皮筋并接 1, 2, 3… 根', 12, '#dc2626', 'start', True),
        _txt(228, 186, '拉到同一标记线 ⇒ W, 2W, 3W', 12, '#334155', 'start'),
        # 纸带点迹：前密渐疏，后段等间距！
        _txt(48, 224, '打出的纸带点迹（注意取后段等距匀速段算末速 v）：', 12, '#0f172a', 'start', True),
        '<rect x="48" y="236" width="320" height="32" fill="#ffffff" stroke="#334155" stroke-width="1.8"/>',
    ]
    pts_x = [64, 72, 84, 102, 128, 162, 202, 242, 282, 322, 360]
    for i, px in enumerate(pts_x):
        col = '#15803d' if i >= 5 else '#64748b'
        parts.append(f'  <circle cx="{px}" cy="252" r="3.5" fill="{col}"/>')
    parts.extend([
        '<path d="M 162 276 L 162 286 L 360 286 L 360 276" fill="none" stroke="#15803d" stroke-width="2"/>',
        _txt(261, 304, '等间距匀速段（橡皮筋已松弛，速度最大）', 12, '#15803d', 'middle', True),
        _txt(208, 336, '必须提前垫高木板平衡阻力，保证松弛后小车匀速！', 12, '#b45309', 'middle', True),

        # 右侧 W-v² 直线
        _card(406, 78, 244, 274, '#f8fafc', '#cbd5e1'),
        _txt(528, 102, '作图化曲为直：W - v² 图像', 13, '#0f766e', 'middle', True),
        _axes(436, 268, 195, 130, 'v²', '功 W'),
        '<line x1="436" y1="268" x2="606" y2="148" stroke="#1d4ed8" stroke-width="2.8"/>',
        '<path d="M 436 268 Q 520 250 600 182" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-dasharray="4,3"/>',
        _txt(588, 142, 'W ∝ v² 直线', 12, '#1d4ed8', 'end', True),
        _txt(588, 224, 'W-v 曲线(难判断)', 12, '#64748b', 'end'),
        _txt(528, 312, '若 W-v² 为过原点直线，', 12, '#0f172a', 'middle', True),
        _txt(528, 332, '即验证了 W ∝ v²（与 ½mv² 一致）', 12, '#15803d', 'middle', True),
    ])
    return _wrap_svg('PHY-EXP-0008', '探究功与速度变化关系：橡皮筋并接与匀速段取法', '通过相同橡皮筋并接绕开变力求功难点，取点迹等距段求最大速度', '\n'.join(parts))


def _draw_exp_0009():
    # 验证机械能守恒：重锤自由下落打点计时器竖直安装与限位孔共线
    parts = [
        _card(28, 78, 310, 274, '#f8fafc', '#cbd5e1'),
        _txt(183, 102, '重锤自由下落竖直安装装置', 13, '#1e3a8a', 'middle', True),
        # 铁架台
        '<rect x="75" y="324" width="130" height="10" fill="#475569"/>',
        '<rect x="95" y="114" width="8" height="210" fill="#475569"/>',
        '<rect x="95" y="136" width="86" height="7" fill="#475569"/>',
        # 竖直打点计时器
        '<rect x="176" y="122" width="44" height="36" rx="4" fill="#cbd5e1" stroke="#334155" stroke-width="2"/>',
        _txt(228, 144, '两限位孔竖直共线', 12, '#dc2626', 'start', True),
        # 纸带竖直穿过
        '<rect x="192" y="96" width="12" height="190" fill="#ffffff" stroke="#1d4ed8" stroke-width="1.6"/>',
        '<circle cx="198" cy="176" r="2.5" fill="#dc2626"/>',
        '<circle cx="198" cy="196" r="2.5" fill="#dc2626"/>',
        '<circle cx="198" cy="222" r="2.5" fill="#dc2626"/>',
        '<circle cx="198" cy="254" r="2.5" fill="#dc2626"/>',
        # 重锤（质量大、体积小）
        '<polygon points="184,286 212,286 206,316 190,316" fill="#64748b" stroke="#1e293b" stroke-width="2"/>',
        _txt(222, 306, '重锤（密度大、体积小）', 12, '#0f172a', 'start', True),

        _card(356, 78, 294, 274, '#f8fafc', '#cbd5e1'),
        _txt(503, 102, '操作规范与核心数据处理公式', 13, '#0f172a', 'middle', True),
        _txt(370, 134, '1. 操作顺序（防漏点）：', 12, '#dc2626', 'start', True),
        _txt(370, 154, '   先接通电源待打点稳定，再释放纸带', 12, '#334155'),
        _txt(370, 182, '2. 验证方程（质量 m 可约去，无需天平）：', 12, '#1d4ed8', 'start', True),
        _txt(370, 202, '   mghₙ = ½ m vₙ²  ⇒  ghₙ = ½ vₙ²', 12.5, '#0f172a', 'start', True),
        _txt(370, 232, '3. 易错禁用式（极其关键）：', 12, '#dc2626', 'start', True),
        _txt(370, 252, '   禁止用 vₙ = gt 或 vₙ = √(2gh) 算速度！', 12, '#dc2626'),
        _txt(370, 272, '   必须用纸带实测：vₙ = (xₙ₊₁ - xₙ₋₁)/(2T)', 12, '#15803d', 'start', True),
        _txt(370, 302, '4. 起点 O 筛选：若从静止打点，前两点间距', 12, '#b45309', 'start', True),
        _txt(370, 322, '   应接近 ½gT² ≈ 2 mm（T=0.02 s）', 12, '#334155'),
        _txt(370, 342, '   实测损失略大因纸带限位孔与空气阻力', 12, '#475569'),
    ]
    return _wrap_svg('PHY-EXP-0009', '验证机械能守恒定律装置与数据处理红线', '两限位孔竖直共线减小摩擦，速度必须从纸带实测平均速度求取', '\n'.join(parts))


def _draw_exp_0010():
    # 斜槽末端碰撞用平抛水平射程 OP / OM / ON 映射速度验证动量守恒
    parts = [
        # 斜槽轨道（左高右平）
        '<path d="M 55 104 Q 105 190 175 190 L 210 190" fill="none" stroke="#334155" stroke-width="5"/>',
        '<line x1="48" y1="312" x2="435" y2="312" stroke="#334155" stroke-width="2.5"/>',
        # 水平末端切线与重锤线
        '<line x1="210" y1="190" x2="210" y2="312" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4,3"/>',
        '<circle cx="210" cy="312" r="4" fill="#0f172a"/>', _txt(210, 330, 'O', 12, '#0f172a', 'middle', True),
        # 碰撞两球
        '<circle cx="195" cy="181" r="8" fill="#1d4ed8"/>', _txt(180, 168, 'm₁', 12, '#1d4ed8', 'end', True),
        '<circle cx="212" cy="182" r="7" fill="#dc2626"/>', _txt(222, 174, 'm₂', 12, '#dc2626', 'start', True),
        # 三条平抛轨迹
        '<path d="M 210 190 Q 258 190 278 312" fill="none" stroke="#1d4ed8" stroke-width="2" stroke-dasharray="5,3"/>',
        '<path d="M 210 190 Q 296 190 336 312" fill="none" stroke="#0f766e" stroke-width="2.4"/>',
        '<path d="M 210 190 Q 345 190 400 312" fill="none" stroke="#dc2626" stroke-width="2.2"/>',
        '<circle cx="278" cy="312" r="4" fill="#1d4ed8"/>', _txt(278, 330, 'M', 12, '#1d4ed8', 'middle', True),
        '<circle cx="336" cy="312" r="4" fill="#0f766e"/>', _txt(336, 330, 'P', 12, '#0f766e', 'middle', True),
        '<circle cx="400" cy="312" r="4" fill="#dc2626"/>', _txt(400, 330, 'N', 12, '#dc2626', 'middle', True),
        _txt(309, 348, '落点先后顺序（m₁ > m₂）：O → M → P → N', 12, '#334155', 'middle', True),

        _card(452, 82, 198, 266, '#f8fafc', '#cbd5e1'),
        _txt(551, 108, '射程代替速度原理与要求', 13, '#0f172a', 'middle', True),
        _txt(464, 138, '1. 下落高度相同 ⇒ t 相等：', 12, '#0f766e', 'start', True),
        _txt(464, 158, '   v = x / t  ⇒  射程即速度！', 12, '#334155'),
        _txt(464, 184, '   验证式：', 12, '#1d4ed8', 'start', True),
        _txt(464, 206, '   m₁·OP = m₁·OM + m₂·ON', 12.5, '#1d4ed8', 'start', True),
        _txt(464, 236, '2. 装置三条刚性要求：', 12, '#dc2626', 'start', True),
        _txt(464, 256, '   ① 斜槽末端切线必须水平', 12, '#334155'),
        _txt(464, 276, '   ② 入射球每次同一高度静止放', 12, '#334155'),
        _txt(464, 296, '   ③ m₁ > m₂（防碰后反弹），', 12, '#dc2626'),
        _txt(464, 314, '      且两球半径相等对心碰撞', 12, '#334155'),
        _txt(464, 336, '   ④ 多次落点用最小圆取圆心', 12, '#475569'),
    ]
    return _wrap_svg('PHY-EXP-0010', '斜槽碰撞实验：用平抛射程映射速度验证动量守恒', '下落时间相等消去时间测量，m₁·OP = m₁·OM + m₂·ON', '\n'.join(parts))


def _draw_exp_0013():
    # 插针法 P1P2P3P4 光路重建与界面画宽误差
    parts = [
        # 玻璃砖实线矩形 (95, 162, 260, 76)
        '<rect x="95" y="162" width="260" height="76" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2.2"/>',
        # 画宽的虚线界面（向下偏置到 y=258）
        '<line x1="95" y1="258" x2="355" y2="258" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="5,3"/>',
        _txt(360, 238, '真实界面 bb\'', 12, '#1d4ed8', 'start', True),
        _txt(360, 262, '画宽界面 b"b"', 12, '#dc2626', 'start', True),
        # 法线
        '<line x1="185" y1="95" x2="185" y2="295" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4,3"/>',
        # 入射光 P1, P2 -> O(185, 162)
        '<line x1="108" y1="96" x2="185" y2="162" stroke="#1e293b" stroke-width="2.4"/>',
        '<circle cx="122" cy="108" r="4" fill="#1d4ed8"/>', _txt(115, 102, 'P₁', 12, '#1d4ed8', 'end', True),
        '<circle cx="154" cy="135" r="4" fill="#1d4ed8"/>', _txt(147, 129, 'P₂', 12, '#1d4ed8', 'end', True),
        # 真实内部折射路径 O(185,162) -> O'(225,238) -> 出射 P3, P4
        '<line x1="185" y1="162" x2="225" y2="238" stroke="#1d4ed8" stroke-width="2.4"/>',
        '<line x1="225" y1="238" x2="320" y2="319" stroke="#1e293b" stroke-width="2.4"/>',
        '<circle cx="256" cy="264" r="4" fill="#1d4ed8"/>', _txt(242, 278, 'P₃', 12, '#1d4ed8', 'end', True),
        '<circle cx="294" cy="297" r="4" fill="#1d4ed8"/>', _txt(282, 312, 'P₄', 12, '#1d4ed8', 'end', True),
        # 错误光路：延长 P4P3 交画宽界面于 O''(248, 258)，连接 O-O''
        '<line x1="185" y1="162" x2="248" y2="258" stroke="#dc2626" stroke-width="2.2" stroke-dasharray="5,3"/>',
        '<circle cx="185" cy="162" r="3.5" fill="#0f172a"/>', _txt(178, 156, 'O', 12, '#0f172a', 'end', True),
        '<circle cx="225" cy="238" r="3.5" fill="#1d4ed8"/>',
        '<circle cx="248" cy="258" r="3.5" fill="#dc2626"/>',
        _txt(166, 134, 'i', 12, '#0f172a', 'end', True),
        _txt(200, 210, 'r真', 12, '#1d4ed8', 'start', True),
        _txt(234, 210, 'r测 > r真', 12, '#dc2626', 'start', True),

        _card(452, 82, 198, 266, '#f8fafc', '#cbd5e1'),
        _txt(551, 108, '插针法操作与误差判别', 13, '#0f172a', 'middle', True),
        _txt(464, 138, '1. 操作规范：', 12, '#1d4ed8', 'start', True),
        _txt(464, 158, '   P₁P₂ 间距适当大，入射角', 12, '#334155'),
        _txt(464, 176, '   不宜太小；严禁用玻璃砖当尺', 12, '#334155'),
        _txt(464, 206, '2. 界面画宽（如左图）：', 12, '#dc2626', 'start', True),
        _txt(464, 226, '   i 不变，但作出的 r测 偏大', 12, '#334155'),
        _txt(464, 246, '   ⇒ n测 = sin i / sin r测 偏小！', 12, '#dc2626', 'start', True),
        _txt(464, 276, '3. 玻璃砖整体平行下移：', 12, '#15803d', 'start', True),
        _txt(464, 296, '   出射光平移，作图连线平行', 12, '#334155'),
        _txt(464, 316, '   原方向 ⇒ r测 不变，n测 准确', 12, '#15803d', 'start', True),
    ]
    return _wrap_svg('PHY-EXP-0013', '插针法测玻璃折射率光路与界面画宽误差图', '界面画宽导致作图折射角 r测 偏大，从而测得折射率 n 偏小', '\n'.join(parts))


def _draw_exp_0014():
    # 光具座器件共轴顺序：光源 -> 滤光片 -> 单缝 -> 双缝 -> 遮光筒 -> 目镜
    parts = [
        # 光具座导轨
        '<rect x="34" y="246" width="612" height="16" rx="3" fill="#475569"/>',
        '<line x1="50" y1="176" x2="625" y2="176" stroke="#dc2626" stroke-width="1.6" stroke-dasharray="5,4"/>',
        _txt(628, 172, '光轴', 12, '#dc2626', 'end', True),
    ]
    items = [
        (72, '光源', '#fde68a', '#b45309', '提供白光'),
        (158, '滤光片', '#fecaca', '#dc2626', '得单色光'),
        (244, '单缝', '#dbeafe', '#1d4ed8', '得线光源'),
        (332, '双缝', '#dcfce7', '#15803d', '相干双光源'),
        (456, '遮光筒', '#e2e8f0', '#334155', '长 L (避杂光)'),
        (586, '测量头/目镜', '#ede9fe', '#7c3aed', '测 Δx'),
    ]
    for cx, name, fill, stroke, desc in items:
        if name == '遮光筒':
            parts.append(f'<rect x="{cx-55}" y="152" width="110" height="48" rx="4" fill="{fill}" stroke="{stroke}" stroke-width="2"/>')
        else:
            parts.append(f'<rect x="{cx-22}" y="142" width="44" height="68" rx="4" fill="{fill}" stroke="{stroke}" stroke-width="2"/>')
        parts.append(f'<line x1="{cx}" y1="210" x2="{cx}" y2="246" stroke="#334155" stroke-width="3"/>')
        parts.append(_txt(cx, 128, name, 12.5, stroke, 'middle', True))
        parts.append(_txt(cx, 232, desc, 12, '#475569', 'middle'))
        if cx < 580:
            nx = cx + 44 if name != '遮光筒' else cx + 66
            parts.append(_arrow(nx - 14, 176, nx + 2, 176, '#dc2626', 'arr-red', 1.8))

    parts.extend([
        _card(34, 276, 612, 74, '#eff6ff', '#bfdbfe'),
        _txt(50, 300, '核心公式与操作铁律：λ = (d / L) · Δx （测量多条亮纹间距 Δx = (xₙ - x₁) / (n - 1) 以减小误差）', 12.5, '#1e3a8a', 'start', True),
        _txt(50, 322, '① 器件严格共轴且单缝必须与双缝保持平行；② 测量头分划板中心刻线务必对齐某条亮纹（或暗纹）中心；③ 螺旋测微器读数需估读。', 12, '#334155'),
        _txt(50, 342, '注意：滤光片在单缝前，若撤去滤光片将看到彩色干涉条纹（中央为白亮纹）。', 12, '#b45309'),
    ])
    return _wrap_svg('PHY-EXP-0014', '双缝干涉测光波长：光具座器件共轴顺序图', '光源 → 滤光片 → 单缝 → 双缝 → 遮光筒 → 测量头', '\n'.join(parts))


def _draw_exp_0015():
    # 金属丝电阻率测量：小阻值电流表外接法电路图
    parts = [
        # 主电路框：电源在下，开关、变阻器（限流/分压）在底/左，上方外接法测量支路
        # 上横线 y=132: x=105 -> 400
        '<line x1="105" y1="132" x2="155" y2="132" stroke="#1e293b" stroke-width="2.2"/>',
        _circuit_meter(170, 132, 'A', '#1d4ed8'),
        '<line x1="185" y1="132" x2="255" y2="132" stroke="#1e293b" stroke-width="2.2"/>',
        _circuit_resistor(290, 132, 70, 20, False, 'Rx (金属丝)', 'top', '#dc2626'),
        '<line x1="325" y1="132" x2="385" y2="132" stroke="#1e293b" stroke-width="2.2"/>',
        # 电压表并联在 Rx 两端 (x=235 到 x=345, 下拉到 y=202)
        '<polyline points="235,132 235,202 275,202" fill="none" stroke="#0f766e" stroke-width="2"/>',
        _circuit_meter(290, 202, 'V', '#0f766e'),
        '<polyline points="305,202 345,202 345,132" fill="none" stroke="#0f766e" stroke-width="2"/>',
        '<circle cx="235" cy="132" r="3.5" fill="#0f766e"/><circle cx="345" cy="132" r="3.5" fill="#0f766e"/>',
        # 左右竖线向下到 y=296
        '<line x1="105" y1="132" x2="105" y2="296" stroke="#1e293b" stroke-width="2.2"/>',
        '<line x1="385" y1="132" x2="385" y2="296" stroke="#1e293b" stroke-width="2.2"/>',
        # 底线：电源 E，开关 S，滑动变阻器 Rp
        '<line x1="105" y1="296" x2="150" y2="296" stroke="#1e293b" stroke-width="2.2"/>',
        '<line x1="150" y1="278" x2="150" y2="314" stroke="#1e293b" stroke-width="2.6"/>',
        '<line x1="160" y1="286" x2="160" y2="306" stroke="#1e293b" stroke-width="3.6"/>',
        _txt(155, 332, 'E', 12, '#0f172a', 'middle', True),
        '<line x1="160" y1="296" x2="215" y2="296" stroke="#1e293b" stroke-width="2.2"/>',
        # 开关 S
        '<circle cx="215" cy="296" r="3" fill="#1e293b"/><line x1="215" y1="296" x2="238" y2="282" stroke="#1e293b" stroke-width="2.2"/><circle cx="242" cy="296" r="3" fill="#1e293b"/>',
        _txt(228, 316, 'S', 12, '#0f172a', 'middle', True),
        '<line x1="242" y1="296" x2="285" y2="296" stroke="#1e293b" stroke-width="2.2"/>',
        # 滑动变阻器 Rp
        _circuit_resistor(315, 296, 60, 18, False, 'Rp', 'bottom', '#1e293b'),
        _arrow(315, 265, 315, 287, '#b45309', 'arr-amber', 2.2),
        '<line x1="345" y1="296" x2="385" y2="296" stroke="#1e293b" stroke-width="2.2"/>',

        _card(420, 82, 230, 266, '#f8fafc', '#cbd5e1'),
        _txt(535, 108, '外接法判据与误差来源', 13, '#0f172a', 'middle', True),
        _txt(432, 138, '1. 为何选电流表外接法？', 12, '#dc2626', 'start', True),
        _txt(432, 158, '   金属丝 Rx 仅几欧姆（小电阻）', 12, '#334155'),
        _txt(432, 176, '   满足 Rx² < R_A·R_V ⇒ 外接', 12, '#1d4ed8', 'start', True),
        _txt(432, 206, '2. 系统误差方向：', 12, '#0f766e', 'start', True),
        _txt(432, 226, '   电压表分流使 I测 = Ix + Iv 偏大', 12, '#334155'),
        _txt(432, 246, '   ⇒ R测 = U/I测 < R真（小外偏小）', 12, '#dc2626', 'start', True),
        _txt(432, 276, '3. 电阻率公式与防温升：', 12, '#b45309', 'start', True),
        _txt(432, 296, '   ρ = R·πd² / (4L)', 12.5, '#0f172a', 'start', True),
        _txt(432, 318, '   控制电流小、通电时间短防发热', 12, '#334155'),
        _txt(432, 336, '   （接入电路的有效长 L 别量错）', 12, '#475569'),
    ]
    return _wrap_svg('PHY-EXP-0015', '金属丝电阻率测量：小阻值电流表外接法电路图', '外接法测小电阻减小误差，但电压表分流使测得阻值略偏小', '\n'.join(parts))


def _draw_exp_0018():
    # 多用电表欧姆挡内部等效电路、红进黑出与非线性表盘刻度
    parts = [
        _card(28, 78, 300, 274, '#f8fafc', '#cbd5e1'),
        _txt(178, 102, '欧姆挡内部电路（红正黑负插孔）', 13, '#1e3a8a', 'middle', True),
        # 虚线表壳
        '<rect x="50" y="116" width="256" height="162" rx="8" fill="#ffffff" stroke="#64748b" stroke-width="1.6" stroke-dasharray="5,3"/>',
        # 表头 G
        _circuit_meter(120, 146, 'G', '#1d4ed8', 16),
        _txt(120, 174, 'Ig, Rg', 12, '#1d4ed8', 'middle'),
        # 调零电阻 R0
        _circuit_resistor(226, 146, 52, 18, False, 'R调', 'top', '#b45309'),
        _arrow(226, 120, 226, 137, '#b45309', 'arr-amber', 2.0),
        '<line x1="136" y1="146" x2="200" y2="146" stroke="#1e293b" stroke-width="2"/>',
        '<polyline points="252,146 286,146 286,238 240,238" fill="none" stroke="#1e293b" stroke-width="2"/>',
        # 内置电池 E, r：正极朝黑表笔，负极朝红表笔！
        '<line x1="224" y1="224" x2="224" y2="252" stroke="#1e293b" stroke-width="2.5"/>',
        '<line x1="214" y1="230" x2="214" y2="246" stroke="#1e293b" stroke-width="3.6"/>',
        _txt(219, 268, '内置电池(E,r)', 12, '#0f172a', 'middle', True),
        '<polyline points="104,146 72,146 72,238 118,238" fill="none" stroke="#1e293b" stroke-width="2"/>',
        '<line x1="118" y1="238" x2="214" y2="238" stroke="#1e293b" stroke-width="2"/>',
        # 红表笔（左）与黑表笔（右）引出到 Rx
        '<line x1="92" y1="238" x2="92" y2="306" stroke="#dc2626" stroke-width="2.8"/>',
        '<circle cx="92" cy="278" r="5" fill="#dc2626"/>',
        _txt(78, 294, '红(+)', 12, '#dc2626', 'end', True),
        '<line x1="266" y1="238" x2="266" y2="306" stroke="#1e293b" stroke-width="2.8"/>',
        '<circle cx="266" cy="278" r="5" fill="#1e293b"/>',
        _txt(280, 294, '黑(-)', 12, '#0f172a', 'start', True),
        # 待测 Rx 在外部底端
        '<line x1="92" y1="306" x2="148" y2="306" stroke="#1e293b" stroke-width="2"/>',
        _circuit_resistor(179, 306, 62, 18, False, 'Rx', 'bottom', '#0f766e'),
        '<line x1="210" y1="306" x2="266" y2="306" stroke="#1e293b" stroke-width="2"/>',
        _arrow(92, 260, 92, 244, '#dc2626', 'arr-red', 2.0),
        _txt(178, 344, '电流总是“红表笔进、黑表笔出”', 12, '#dc2626', 'middle', True),

        # 右侧非线性表盘刻度
        _card(348, 78, 304, 274, '#f8fafc', '#cbd5e1'),
        _txt(500, 102, '欧姆表盘非线性刻度（左密右疏）', 13, '#0f766e', 'middle', True),
        # 圆弧表盘
        '<path d="M 380 218 A 120 120 0 0 1 620 218" fill="none" stroke="#1e293b" stroke-width="2.8"/>',
        # 刻度线与标注：左端 ∞，中间 R中 (I = Ig/2)，右端 0
        '<line x1="380" y1="218" x2="394" y2="218" stroke="#dc2626" stroke-width="2.2"/>',
        _txt(376, 206, '∞', 14, '#dc2626', 'middle', True),
        '<line x1="418" y1="150" x2="428" y2="160" stroke="#334155" stroke-width="2"/>',
        _txt(410, 144, '100', 12, '#334155', 'middle'),
        '<line x1="500" y1="98" x2="500" y2="115" stroke="#1d4ed8" stroke-width="2.6"/>',
        _txt(500, 130, 'R中 (I=½Ig)', 12, '#1d4ed8', 'middle', True),
        '<line x1="560" y1="126" x2="552" y2="138" stroke="#334155" stroke-width="2"/>',
        _txt(570, 122, '5', 12, '#334155', 'middle'),
        '<line x1="620" y1="218" x2="606" y2="218" stroke="#15803d" stroke-width="2.2"/>',
        _txt(624, 206, '0 Ω', 13, '#15803d', 'middle', True),
        # 指针
        '<line x1="500" y1="230" x2="500" y2="138" stroke="#dc2626" stroke-width="2.2" marker-end="url(#arr-red)"/>',
        '<circle cx="500" cy="230" r="5" fill="#1e293b"/>',

        _card(364, 246, 272, 94, '#ffffff', '#e2e8f0'),
        _txt(376, 268, '• I = E / (R内 + Rx)，其中 R内 = R中 = E / Ig', 12, '#0f172a', 'start', True),
        _txt(376, 289, '• 读数在中值刻度附近（⅓~⅔偏角）最准', 12, '#1d4ed8'),
        _txt(376, 310, '• 偏角过大(靠0)→换小挡；偏角过小→换大挡', 12, '#dc2626'),
        _txt(376, 330, '• 每次换挡后必须重新欧姆调零！', 12, '#b45309', 'start', True),
    ]
    return _wrap_svg('PHY-EXP-0018', '多用电表欧姆挡内部原理与非线性表盘刻度', '内置电源正极连黑表笔插孔；中值电阻等于该倍率下的内阻', '\n'.join(parts))


def _draw_exp_0020():
    # 油膜法方格纸“过半格算1、不足舍去”数格面积图
    parts = [
        _card(28, 78, 315, 274, '#f8fafc', '#cbd5e1'),
        _txt(185, 102, '1 cm × 1 cm 方格纸油膜轮廓计数', 13, '#1e3a8a', 'middle', True),
    ]
    gx0, gy0, cell, cols, rows = 58, 118, 28, 9, 7
    # 7x9 grid
    # 预设油膜内部哪些格为满/过半 (1) vs 不足半格 (0) vs 外
    # 画一个闭合有机轮廓
    contour = 'M 110 158 C 145 128, 225 130, 265 162 C 292 184, 288 252, 242 276 C 192 298, 115 282, 92 240 C 74 206, 86 176, 110 158 Z'
    # 选中过半格子的行列坐标 (r, c)
    counted = {
        (1, 2), (1, 3), (1, 4), (1, 5), (1, 6),
        (2, 1), (2, 2), (2, 3), (2, 4), (2, 5), (2, 6), (2, 7),
        (3, 1), (3, 2), (3, 3), (3, 4), (3, 5), (3, 6), (3, 7),
        (4, 1), (4, 2), (4, 3), (4, 4), (4, 5), (4, 6),
        (5, 2), (5, 3), (5, 4), (5, 5),
    }
    discarded = {(1, 1), (1, 7), (4, 7), (5, 1), (5, 6), (6, 3), (6, 4)}
    for r in range(rows):
        for c in range(cols):
            x = gx0 + c * cell
            y = gy0 + r * cell
            fill = '#dcfce7' if (r, c) in counted else ('#f1f5f9' if (r, c) in discarded else '#ffffff')
            parts.append(f'  <rect x="{x}" y="{y}" width="{cell}" height="{cell}" fill="{fill}" stroke="#cbd5e1" stroke-width="1"/>')
            if (r, c) in counted:
                parts.append(f'  <text x="{x+cell/2}" y="{y+cell/2+4}" text-anchor="middle" font-size="12" fill="#15803d" font-weight="bold">✓</text>')
            elif (r, c) in discarded:
                parts.append(f'  <text x="{x+cell/2}" y="{y+cell/2+4}" text-anchor="middle" font-size="12" fill="#94a3b8">×</text>')

    parts.extend([
        f'  <path d="{contour}" fill="#93c5fd" fill-opacity="0.28" stroke="#1d4ed8" stroke-width="2.8"/>',
        _txt(185, 336, '✓ 满格或过半格算 1 格  |  × 不足半格舍去', 12, '#0f172a', 'middle', True),

        _card(360, 78, 290, 274, '#f8fafc', '#cbd5e1'),
        _txt(505, 102, '换算链条与典型误差方向', 13, '#0f172a', 'middle', True),
        _txt(374, 134, '1. 纯油酸体积计算（稀释液！）：', 12, '#1d4ed8', 'start', True),
        _txt(374, 156, '   ① 1 滴溶液体积：V滴 = V₀ / N滴', 12, '#334155'),
        _txt(374, 178, '   ② 1 滴中纯油酸：V纯 = V滴 × η浓度', 12, '#0f172a', 'start', True),
        _txt(374, 208, '2. 单分子层直径估算：', 12, '#15803d', 'start', True),
        _txt(374, 230, '   d = V纯 / S （单分子紧密球/立方模型）', 12.5, '#15803d', 'start', True),
        _txt(374, 262, '3. 易错操作误差分析：', 12, '#dc2626', 'start', True),
        _txt(374, 284, '   • 油酸未完全散开（或痱子粉太厚）', 12, '#334155'),
        _txt(374, 304, '     ⇒ S 测偏小 ⇒ d 测偏大！', 12, '#dc2626', 'start', True),
        _txt(374, 326, '   • 滴数少算 1 滴 ⇒ V纯 偏大 ⇒ d 偏大', 12, '#334155'),
        _txt(374, 344, '   • 酒精随挥发/溶解，只算纯油酸体积', 12, '#475569'),
    ])
    return _wrap_svg('PHY-EXP-0020', '油膜法估测分子大小：方格纸数格与稀释换算图', '以“过半格算1、不足舍去”统计单分子油膜面积 S，d = V纯 / S', '\n'.join(parts))


def _draw_exp_0021():
    # 单刀双掷开关充放电电路 + I-t 积分面积 = ΔQ
    parts = [
        _card(28, 78, 285, 274, '#f8fafc', '#cbd5e1'),
        _txt(170, 102, '单刀双掷开关充放电电路', 13, '#1e3a8a', 'middle', True),
        # 左竖支路：电池 E
        '<polyline points="72,185 72,136 125,136" fill="none" stroke="#1e293b" stroke-width="2.2"/>',
        '<line x1="56" y1="185" x2="88" y2="185" stroke="#1e293b" stroke-width="2.6"/>',
        '<line x1="63" y1="196" x2="81" y2="196" stroke="#1e293b" stroke-width="3.6"/>',
        _txt(50, 195, 'E', 12, '#0f172a', 'end', True),
        '<polyline points="72,196 72,306 270,306" fill="none" stroke="#1e293b" stroke-width="2.2"/>',
        # 接点 1 (充电), 接点 2 (放电), 刀闸在 (145, 166)
        '<circle cx="125" cy="136" r="4" fill="#1d4ed8"/>', _txt(125, 126, '1(充)', 12, '#1d4ed8', 'middle', True),
        '<circle cx="125" cy="196" r="4" fill="#dc2626"/>', _txt(106, 200, '2(放)', 12, '#dc2626', 'end', True),
        '<circle cx="158" cy="166" r="4" fill="#0f172a"/>',
        '<line x1="158" y1="166" x2="128" y2="139" stroke="#1d4ed8" stroke-width="2.6"/>',
        _txt(166, 155, 'S', 12, '#0f172a', 'start', True),
        # 电阻 R 从 125,196 向下到 306
        '<polyline points="125,196 125,222" fill="none" stroke="#1e293b" stroke-width="2.2"/>',
        _circuit_resistor(125, 250, 50, 18, True, 'R', 'right', '#dc2626'),
        '<line x1="125" y1="275" x2="125" y2="306" stroke="#1e293b" stroke-width="2.2"/>',
        # 电流传感器 A 与电容 C 在右竖支路
        '<line x1="158" y1="166" x2="270" y2="166" stroke="#1e293b" stroke-width="2.2"/>',
        _circuit_meter(216, 166, 'I', '#0f766e', 14),
        '<line x1="270" y1="166" x2="270" y2="225" stroke="#1e293b" stroke-width="2.2"/>',
        '<line x1="248" y1="225" x2="292" y2="225" stroke="#1d4ed8" stroke-width="3.2"/>',
        '<line x1="248" y1="239" x2="292" y2="239" stroke="#1d4ed8" stroke-width="3.2"/>',
        _txt(238, 237, 'C', 13, '#1d4ed8', 'end', True),
        '<line x1="270" y1="239" x2="270" y2="306" stroke="#1e293b" stroke-width="2.2"/>',
        _txt(170, 338, '掷 1 充电（上正下负）；掷 2 反向放电', 12, '#334155', 'middle', True),

        # 右侧 I-t 曲线与积分面积
        _card(330, 78, 322, 274, '#f8fafc', '#cbd5e1'),
        _txt(491, 102, 'I-t 曲线下的面积 = 迁移电荷量 Q', 13, '#dc2626', 'middle', True),
        _axes(368, 258, 250, 130, 't', 'I'),
    ]
    pts_it = [(368 + i*6, 258 - 118 * math.exp(-i*0.095)) for i in range(38)]
    area_pts = [(368, 258)] + pts_it + [(pts_it[-1][0], 258)]
    poly_a = ' '.join(f'{x:.1f},{y:.1f}' for x, y in area_pts)
    parts.extend([
        f'  <polygon points="{poly_a}" fill="#fecaca" fill-opacity="0.55"/>',
        _poly(pts_it, '#dc2626', 2.8),
        _txt(455, 224, '阴影面积 = Q = ΣIΔt', 12, '#991b1b', 'middle', True),
        _txt(380, 290, '1. 充电完成时 U_C = E，电容电量 Q = CE', 12, '#0f172a', 'start', True),
        _txt(380, 314, '2. 方格纸数格求 I-t 面积得 Q ⇒ C = Q / U', 12, '#1d4ed8', 'start', True),
        _txt(380, 338, '3. 放电电流方向与充电时相反（图线在 t 轴下方）', 12, '#b45309'),
    ])
    return _wrap_svg('PHY-EXP-0021', '电容器充放电切换电路与 I-t 曲线积分面积求电量', '通过 I-t 曲线与时间轴围成的面积（数格积分）测出总电荷量 Q', '\n'.join(parts))


def _draw_exp_0022():
    # 条形磁铁 N/S 极插拔螺线管与零刻度居中检流计指针偏转
    parts = [
        _card(28, 78, 330, 274, '#f8fafc', '#cbd5e1'),
        _txt(193, 102, '磁铁插拔螺线管与检流计偏转', 13, '#1e3a8a', 'middle', True),
        # 条形磁铁 (N红朝下, S蓝朝上)
        '<rect x="135" y="114" width="32" height="38" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>',
        '<rect x="135" y="152" width="32" height="38" fill="#fecaca" stroke="#dc2626" stroke-width="2"/>',
        _txt(151, 138, 'S', 13, '#1e3a8a', 'middle', True),
        _txt(151, 176, 'N', 13, '#991b1b', 'middle', True),
        _arrow(182, 130, 182, 186, '#dc2626', 'arr-red', 2.6),
        _txt(192, 162, 'v 插入', 12, '#dc2626', 'start', True),
        # 螺线管线圈
        '<rect x="115" y="212" width="72" height="94" rx="6" fill="#f1f5f9" stroke="#334155" stroke-width="2"/>',
    ]
    for cy in range(224, 298, 14):
        parts.append(f'  <path d="M 115 {cy} Q 151 {cy+10} 187 {cy}" fill="none" stroke="#b45309" stroke-width="2.4"/>')
    parts.extend([
        '<polyline points="187,224 265,224 265,244" fill="none" stroke="#1e293b" stroke-width="2"/>',
        '<polyline points="187,294 265,294 265,274" fill="none" stroke="#1e293b" stroke-width="2"/>',
        # 零刻度居中检流计 G
        '<circle cx="265" cy="259" r="24" fill="#ffffff" stroke="#1d4ed8" stroke-width="2.4"/>',
        _txt(265, 244, '0', 12, '#475569', 'middle', True),
        '<line x1="265" y1="274" x2="278" y2="246" stroke="#dc2626" stroke-width="2.4"/>',
        _txt(265, 298, '零刻度居中 G', 12, '#1d4ed8', 'middle', True),
        _txt(193, 336, 'N极插入：原Φ向下↑ → B感向上(同极相斥)', 12, '#0f766e', 'middle', True),

        _card(376, 78, 274, 274, '#f8fafc', '#cbd5e1'),
        _txt(513, 102, '实验步骤与“增反减同”四步链', 13, '#0f172a', 'middle', True),
        _txt(390, 134, '① 必做试触：先查清电流从哪个接线柱', 12, '#dc2626', 'start', True),
        _txt(390, 154, '   流入 G 时，指针向哪一侧偏转！', 12, '#334155'),
        _txt(390, 184, '② 四类磁通变化与“来拒去留”规律：', 12, '#1d4ed8', 'start', True),
        _txt(390, 206, '   • N 极插入：Φ↓增 → 感生上端呈 N 极', 12, '#334155'),
        _txt(390, 226, '   • N 极拔出：Φ↓减 → 感生上端呈 S 极', 12, '#334155'),
        _txt(390, 246, '   • S 极插入：Φ↑增 → 感生上端呈 S 极', 12, '#334155'),
        _txt(390, 266, '   • S 极拔出：Φ↑减 → 感生上端呈 N 极', 12, '#334155'),
        _txt(390, 298, '③ 右手螺旋定则定螺线管感应电流方向', 12, '#15803d', 'start', True),
        _txt(390, 326, '注意：仅改变磁铁极性或运动方向，偏转反向', 12, '#475569'),
    ])
    return _wrap_svg('PHY-EXP-0022', '探究楞次定律实验：磁铁插拔与检流计指针偏转', '实验前先用干电池试触确定指针偏转与电流流向对应关系', '\n'.join(parts))


def _draw_exp_0023():
    # 热敏/光敏电阻串联分压传感器读数电路图
    parts = [
        _card(28, 78, 300, 274, '#f8fafc', '#cbd5e1'),
        _txt(178, 102, '串联分压传感器读数电路', 13, '#1e3a8a', 'middle', True),
        # 主回路
        '<polyline points="85,180 85,134 275,134 275,296 85,296 85,204" fill="none" stroke="#1e293b" stroke-width="2.2"/>',
        '<line x1="69" y1="180" x2="101" y2="180" stroke="#1e293b" stroke-width="2.6"/>',
        '<line x1="76" y1="191" x2="94" y2="191" stroke="#1e293b" stroke-width="3.6"/>',
        _txt(54, 190, 'E', 12, '#0f172a', 'end', True),
        # 顶边 R0 与 传感器 Rt
        _circuit_resistor(145, 134, 48, 18, False, 'R₀(定值)', 'top', '#1d4ed8'),
        _circuit_resistor(226, 134, 48, 18, False, 'Rs(敏感)', 'top', '#dc2626'),
        # 电压表并联在 R0 两端输出 U_out
        '<polyline points="114,134 114,205 130,205" fill="none" stroke="#0f766e" stroke-width="2"/>',
        _circuit_meter(145, 205, 'V', '#0f766e'),
        '<polyline points="160,205 176,205 176,134" fill="none" stroke="#0f766e" stroke-width="2"/>',
        '<circle cx="114" cy="134" r="3.5" fill="#0f766e"/><circle cx="176" cy="134" r="3.5" fill="#0f766e"/>',
        _txt(145, 240, 'U输出 = E · R₀ / (R₀ + Rs)', 12, '#0f766e', 'middle', True),
        _txt(178, 326, '若要信号随环境升高而增大，', 12, '#334155', 'middle'),
        _txt(178, 344, '则负温度系数热敏电阻 Rs↓ → U₀↑', 12, '#dc2626', 'middle', True),

        # 右侧 Rt-T 曲线与光敏对比
        _card(348, 78, 304, 274, '#f8fafc', '#cbd5e1'),
        _txt(500, 102, '常见敏感元件特征曲线', 13, '#b45309', 'middle', True),
        _axes(386, 224, 225, 98, '温度 T / 光照强度', '阻值 Rs'),
        '<path d="M 398 134 Q 445 204 595 214" fill="none" stroke="#dc2626" stroke-width="2.8"/>',
        _txt(525, 178, 'NTC 热敏 / 光敏电阻', 12, '#dc2626', 'middle', True),
        _txt(525, 196, '(温度↑或光照↑ ⇒ Rs↓)', 12, '#dc2626', 'middle'),
        '<line x1="398" y1="196" x2="595" y2="152" stroke="#1d4ed8" stroke-width="2.2" stroke-dasharray="5,3"/>',
        _txt(550, 144, '金属热电阻', 12, '#1d4ed8', 'middle', True),
        _card(364, 250, 272, 88, '#ffffff', '#e2e8f0'),
        _txt(376, 272, '• R₀ 既作分压取样又起限流保护作用', 12, '#0f172a', 'start', True),
        _txt(376, 294, '• 电压表换接在 Rs 两端则输出趋势反转', 12, '#1d4ed8'),
        _txt(376, 316, '• 非理想电表并联会产生负载分流误差', 12, '#b45309'),
    ]
    return _wrap_svg('PHY-EXP-0023', '热敏与光敏电阻串联分压传感器读数电路', '根据敏感元件阻值单调性，在分压公式中确定输出电压方向', '\n'.join(parts))


def _draw_exp_0024():
    # 并联半偏法测电流表内阻电路 (S1, S2, R, Rs)
    parts = [
        # 主干回路：电源 E, S1, 大电阻 R, 微安表 G
        '<polyline points="75,180 75,128 380,128 380,298 75,298 75,204" fill="none" stroke="#1e293b" stroke-width="2.2"/>',
        '<line x1="59" y1="180" x2="91" y2="180" stroke="#1e293b" stroke-width="2.6"/>',
        '<line x1="66" y1="191" x2="84" y2="191" stroke="#1e293b" stroke-width="3.6"/>',
        _txt(50, 190, 'E', 12, '#0f172a', 'end', True),
        # 顶边：S1 与 R
        '<circle cx="135" cy="128" r="3.5" fill="#1e293b"/><line x1="135" y1="128" x2="162" y2="112" stroke="#1e293b" stroke-width="2.2"/><circle cx="165" cy="128" r="3.5" fill="#1e293b"/>',
        _txt(150, 108, 'S₁', 12, '#0f172a', 'middle', True),
        _circuit_resistor(245, 128, 60, 18, False, 'R (R ≫ Rg)', 'top', '#1d4ed8'),
        _arrow(245, 158, 245, 138, '#b45309', 'arr-amber', 2.0),
        # 右侧微安表 G (在 x=380, y=205)
        _circuit_meter(380, 205, 'G', '#dc2626', 17),
        _txt(404, 209, 'Rg', 12, '#dc2626', 'start', True),
        # 并联支路在 x=265: S2 与 电阻箱 Rs
        '<polyline points="265,128 265,205 265,298" fill="none" stroke="#0f766e" stroke-width="2"/>',
        '<circle cx="265" cy="128" r="3.5" fill="#0f766e"/><circle cx="265" cy="298" r="3.5" fill="#0f766e"/>',
        # S2 在上段 (265, 165)
        '<rect x="256" y="150" width="18" height="28" fill="#ffffff"/>',
        '<circle cx="265" cy="152" r="3" fill="#0f766e"/><line x1="265" y1="152" x2="278" y2="174" stroke="#0f766e" stroke-width="2.2"/><circle cx="265" cy="176" r="3" fill="#0f766e"/>',
        _txt(284, 168, 'S₂', 12, '#0f766e', 'start', True),
        # 电阻箱 Rs 在下段 (265, 238)
        _circuit_resistor(265, 240, 48, 18, True, 'Rₛ(电阻箱)', 'right', '#0f766e'),

        _card(432, 82, 218, 266, '#f8fafc', '#cbd5e1'),
        _txt(541, 108, '并联半偏法两步操作与误差', 13, '#0f172a', 'middle', True),
        _txt(444, 138, '① 闭 S₁ 断 S₂：', 12, '#1d4ed8', 'start', True),
        _txt(444, 158, '   调 R 使表头 G 满偏 (I_g)', 12, '#334155'),
        _txt(444, 186, '② 保持 R 不变，闭合 S₂：', 12, '#0f766e', 'start', True),
        _txt(444, 206, '   调电阻箱 Rₛ 使 G 半偏 (½I_g)', 12, '#334155'),
        _txt(444, 226, '   近似得：R_g测 = Rₛ', 12.5, '#0f172a', 'start', True),
        _txt(444, 256, '3. 误差根源（关键偏小结论）：', 12, '#dc2626', 'start', True),
        _txt(444, 276, '   并入 Rₛ 后总电阻略减小', 12, '#334155'),
        _txt(444, 296, '   ⇒ 干路总电流 I > I_g', 12, '#334155'),
        _txt(444, 316, '   ⇒ Iₛ > ½I_g ⇒ Rₛ < R_g真', 12, '#dc2626', 'start', True),
        _txt(444, 336, '   （选大 E 和大 R 可减小误差）', 12, '#475569'),
    ]
    return _wrap_svg('PHY-EXP-0024', '并联半偏法测电流表内阻电路与系统误差分析', '要求 R ≫ Rg 维持干路电流近似不变；因总阻微降导致测量值偏小', '\n'.join(parts))


def _draw_exp_0025():
    # 向心力演示器双塔轮控制 ω、m、r 装置原理图
    parts = [
        # 底座与左右转盘轴
        '<rect x="50" y="294" width="385" height="22" rx="4" fill="#475569"/>',
        # 左长槽与右短槽立柱 + 标尺
        '<rect x="122" y="138" width="12" height="156" fill="#cbd5e1" stroke="#334155" stroke-width="1.6"/>',
        '<rect x="336" y="138" width="12" height="156" fill="#cbd5e1" stroke="#334155" stroke-width="1.6"/>',
        # 弹簧测力标尺露出的格数
        '<rect x="124" y="106" width="8" height="32" fill="#fecaca" stroke="#dc2626" stroke-width="1.4"/>',
        '<rect x="338" y="122" width="8" height="16" fill="#fecaca" stroke="#dc2626" stroke-width="1.4"/>',
        _txt(128, 98, '标尺格数(F₁)', 12, '#dc2626', 'middle', True),
        _txt(342, 114, '标尺格数(F₂)', 12, '#dc2626', 'middle', True),
        # 横槽臂与小球
        '<rect x="65" y="164" width="126" height="10" fill="#94a3b8" stroke="#334155" stroke-width="1.5"/>',
        '<circle cx="88" cy="158" r="10" fill="#1d4ed8"/>',
        _txt(88, 142, 'm₁, r₁', 12, '#1d4ed8', 'middle', True),
        '<rect x="279" y="164" width="126" height="10" fill="#94a3b8" stroke="#334155" stroke-width="1.5"/>',
        '<circle cx="384" cy="158" r="10" fill="#0f766e"/>',
        _txt(384, 142, 'm₂, r₂', 12, '#0f766e', 'middle', True),
        # 双塔轮（左侧阶梯大中小，右侧小中大）+ 皮带连接
        '<rect x="104" y="220" width="48" height="14" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.6"/>',
        '<rect x="94" y="236" width="68" height="14" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.6"/>',
        '<rect x="84" y="252" width="88" height="14" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.6"/>',
        '<rect x="328" y="220" width="28" height="14" fill="#dcfce7" stroke="#15803d" stroke-width="1.6"/>',
        '<rect x="318" y="236" width="48" height="14" fill="#dcfce7" stroke="#15803d" stroke-width="1.6"/>',
        '<rect x="308" y="252" width="68" height="14" fill="#dcfce7" stroke="#15803d" stroke-width="1.6"/>',
        # 皮带套在中层塔轮 (y=236..250)
        '<line x1="162" y1="238" x2="318" y2="238" stroke="#b45309" stroke-width="2.4"/>',
        '<line x1="162" y1="248" x2="318" y2="248" stroke="#b45309" stroke-width="2.4"/>',
        _txt(240, 232, '皮带传动：线速度 v 相等', 12, '#b45309', 'middle', True),
        _txt(240, 266, 'ω₁ : ω₂ = R塔₂ : R塔₁', 12, '#1d4ed8', 'middle', True),
        _txt(240, 336, '摇动手柄驱动双塔轮转动，通过标尺格数读出 F₁ : F₂', 12, '#334155', 'middle'),

        _card(452, 82, 198, 266, '#f8fafc', '#cbd5e1'),
        _txt(551, 108, '控制变量法与向心力公式', 13, '#0f172a', 'middle', True),
        _txt(464, 138, '公式：Fₙ = m ω² r', 13, '#dc2626', 'start', True),
        _txt(464, 168, '1. 探究 F 与 m 关系：', 12, '#1d4ed8', 'start', True),
        _txt(464, 188, '   皮带套同径塔轮 (ω₁=ω₂)', 12, '#334155'),
        _txt(464, 206, '   且放同半径 r 槽，换质量 m', 12, '#334155'),
        _txt(464, 234, '2. 探究 F 与 r 关系：', 12, '#0f766e', 'start', True),
        _txt(464, 254, '   ω 相同、m 相同，改半径 r', 12, '#334155'),
        _txt(464, 282, '3. 探究 F 与 ω 关系：', 12, '#b45309', 'start', True),
        _txt(464, 302, '   m、r 相同，将皮带移到不同', 12, '#334155'),
        _txt(464, 320, '   半径比塔轮（注意反比关系！）', 12, '#b45309'),
    ]
    return _wrap_svg('PHY-EXP-0025', '向心力演示器双塔轮控制变量装置原理图', '皮带套在半径不同的塔轮上可按 R₂:R₁ 控制角速度 ω 之比', '\n'.join(parts))


# ---------------------------------------------------------------------------
# 注册全部 50 课渲染器
# ---------------------------------------------------------------------------

RENDERERS = {
    'PHY-THERM-0001': _draw_therm_0001,
    'PHY-THERM-0003': _draw_therm_0003,
    'PHY-THERM-0004': _draw_therm_0004,
    'PHY-THERM-0009': _draw_therm_0009,
    'PHY-THERM-0010': _draw_therm_0010,
    'PHY-THERM-0011': _draw_therm_0011,
    'PHY-THERM-0012': _draw_therm_0012,
    'PHY-THERM-0014': _draw_therm_0014,
    'PHY-THERM-0016': _draw_therm_0016,
    'PHY-THERM-0017': _draw_therm_0017,
    'PHY-WAVE-0006': _draw_wave_0006,
    'PHY-WAVE-0010': _draw_wave_0010,
    'PHY-WAVE-0011': _draw_wave_0011,
    'PHY-WAVE-0012': _draw_wave_0012,
    'PHY-WAVE-0013': _draw_wave_0013,
    'PHY-WAVE-0014': _draw_wave_0014,
    'PHY-WAVE-0015': _draw_wave_0015,
    'PHY-OPT-0001': _draw_opt_0001,
    'PHY-OPT-0004': _draw_opt_0004,
    'PHY-OPT-0005': _draw_opt_0005,
    'PHY-OPT-0006': _draw_opt_0006,
    'PHY-OPT-0007': _draw_opt_0007,
    'PHY-OPT-0008': _draw_opt_0008,
    'PHY-OPT-0009': _draw_opt_0009,
    'PHY-MOD-0001': _draw_mod_0001,
    'PHY-MOD-0004': _draw_mod_0004,
    'PHY-MOD-0006': _draw_mod_0006,
    'PHY-MOD-0009': _draw_mod_0009,
    'PHY-MOD-0012': _draw_mod_0012,
    'PHY-MOD-0013': _draw_mod_0013,
    'PHY-MOD-0016': _draw_mod_0016,
    'PHY-EXP-0001': _draw_exp_0001,
    'PHY-EXP-0002': _draw_exp_0002,
    'PHY-EXP-0003': _draw_exp_0003,
    'PHY-EXP-0004': _draw_exp_0004,
    'PHY-EXP-0005': _draw_exp_0005,
    'PHY-EXP-0007': _draw_exp_0007,
    'PHY-EXP-0008': _draw_exp_0008,
    'PHY-EXP-0009': _draw_exp_0009,
    'PHY-EXP-0010': _draw_exp_0010,
    'PHY-EXP-0013': _draw_exp_0013,
    'PHY-EXP-0014': _draw_exp_0014,
    'PHY-EXP-0015': _draw_exp_0015,
    'PHY-EXP-0018': _draw_exp_0018,
    'PHY-EXP-0020': _draw_exp_0020,
    'PHY-EXP-0021': _draw_exp_0021,
    'PHY-EXP-0022': _draw_exp_0022,
    'PHY-EXP-0023': _draw_exp_0023,
    'PHY-EXP-0024': _draw_exp_0024,
    'PHY-EXP-0025': _draw_exp_0025,
}


def render_svg(kid):
    """按 knowledge_id 生成专属精准静态物理 SVG；不属于本模块 50 课返回 None。"""
    fn = RENDERERS.get(kid)
    if fn is None:
        return None
    return fn()


def generate_all(out_dir=OUT_DIR):
    """批量写出 50 张静态物理 SVG 并校验 XML 合法性。"""
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    generated = []
    for kid in TARGET_KIDS:
        svg_text = render_svg(kid)
        if not svg_text:
            raise RuntimeError(f'Missing renderer for {kid}')
        ET.fromstring(svg_text)
        out_path = out_dir / f'{kid}.svg'
        out_path.write_text(svg_text, encoding='utf-8', newline='\n')
        generated.append(out_path)
    return generated


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    assert set(RENDERERS.keys()) == set(TARGET_KIDS), 'RENDERERS 与 TARGET_KIDS 不一致'
    paths = generate_all()
    print(f'[OK] tools/physics_svg_other.py 已生成并验证 {len(paths)} 张精准静态物理 SVG。')
    return 0


if __name__ == '__main__':
    sys.exit(main())
