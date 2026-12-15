#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tools/build_physics_figures.py — 物理 196 课精准静态原理图统一调度构建与校验工具。

架构职责（Phase 2 重构后）：
  - 调度 `tools/physics_svg_mech_em.py`（MECH 25 + EM 32 + SYN 1 = 58 张）
  - 调度 `tools/physics_svg_other.py`（THERM 10 + WAVE 7 + OPT 7 + MOD 7 + EXP 19 = 50 张）
  - 统一输出至 `assets/figures/physics/<KID>.svg`（共 108 张精准静态原理图，不再生成旧模板 `*-fig1.svg`）
  - 校验 108 张 `<KID>.svg` 存在、非空、XML 合法、字体 >= 12px，且确保 `*-fig1.svg` 与冗余旧文件零残留；
    同时核查 `PHY-BASE-0001..0004` 原有 `assets/diagrams/physics-foundations-PHY-BASE-000X.svg` 完整保留。

用法：
    python -X utf8 tools/build_physics_figures.py
    python -X utf8 tools/build_physics_figures.py --verify
"""

import argparse
import json
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOOLS_DIR = Path(__file__).resolve().parent
MAP_PATH = ROOT / 'content' / 'physics_tiaotiao_map.json'
OUT_DIR = ROOT / 'assets' / 'figures' / 'physics'
DIAGRAMS_DIR = ROOT / 'assets' / 'diagrams'

if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

import physics_svg_mech_em  # noqa: E402
import physics_svg_other  # noqa: E402


def render_svg(kid):
    """按 knowledge_id 分派到对应静态图生成器；非 108 张精准静态图课程返回 None。"""
    svg = physics_svg_mech_em.render_svg(kid)
    if svg is not None:
        return svg
    return physics_svg_other.render_svg(kid)


def build_all(out_dir=OUT_DIR):
    """统一生成全部 108 张精准静态物理 SVG，并清理任何残留的 *-fig1.svg 模板文件。"""
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    # 防重叠检查：两个生成器负责的 KID 集合必须互斥且共 108 课
    mech_em_kids = set(physics_svg_mech_em.SUPPORTED_KIDS)
    other_kids = set(physics_svg_other.TARGET_KIDS)
    overlap = mech_em_kids & other_kids
    if overlap:
        raise RuntimeError(f'静态图生成器职责重叠: {sorted(overlap)}')
    if len(mech_em_kids) != 58 or len(other_kids) != 50:
        raise RuntimeError(f'静态图课数异常: mech_em={len(mech_em_kids)}, other={len(other_kids)}')

    rc = physics_svg_mech_em.generate_all(out_dir)
    if rc not in (0, None):
        return rc
    other_paths = physics_svg_other.generate_all(out_dir)

    # 严格只清理旧模板遗留 *-fig1.svg 与冗余 PHY-BASE-0003-si-units.svg，绝不删 <KID>.svg
    removed_legacy = 0
    for stale in sorted(out_dir.glob('*-fig1.svg')):
        stale.unlink()
        removed_legacy += 1
    si_dup = out_dir / 'PHY-BASE-0003-si-units.svg'
    if si_dup.is_file():
        si_dup.unlink()
        removed_legacy += 1

    print(
        f'[OK] 精准静态 SVG 统一构建完成: MECH/EM/SYN {len(mech_em_kids)} 张 + '
        f'THERM/WAVE/OPT/MOD/EXP {len(other_paths)} 张 = 共 {len(mech_em_kids) + len(other_paths)} 张 → '
        f'{out_dir.relative_to(ROOT)}'
        + (f'（同时清理残留旧模板 {removed_legacy} 张）' if removed_legacy else '')
    )
    return 0


def verify_all(out_dir=OUT_DIR):
    """全量校验 108 张 <KID>.svg + 4 张 BASE 既有图，且确认 0 张旧模板残留。"""
    out_dir = Path(out_dir)
    errors = []

    expected_kids = sorted(set(physics_svg_mech_em.SUPPORTED_KIDS) | set(physics_svg_other.TARGET_KIDS))
    if len(expected_kids) != 108:
        errors.append(f'预期静态图数量应为 108，实际为 {len(expected_kids)}')

    for kid in expected_kids:
        p = out_dir / f'{kid}.svg'
        if not p.is_file():
            errors.append(f'{kid}: 缺失精准静态图 {p.name}')
            continue
        raw = p.read_text(encoding='utf-8')
        if len(raw) < 400:
            errors.append(f'{kid}: SVG 内容过短 ({len(raw)} bytes)')
            continue
        try:
            root = ET.fromstring(raw)
        except ET.ParseError as exc:
            errors.append(f'{kid}: XML 解析失败: {exc}')
            continue
        if root.attrib.get('viewBox') != '0 0 680 380':
            errors.append(f'{kid}: viewBox 非 0 0 680 380 ({root.attrib.get("viewBox")!r})')
        for el in root.iter():
            fs = el.attrib.get('font-size')
            if fs is not None and float(fs) < 12.0:
                errors.append(f'{kid}: 存在小于 12px 的字号 ({fs})')
                break

    # 校验无多余 <KID>.svg 或旧模板残留
    leftover_fig1 = sorted(p.name for p in out_dir.glob('*-fig1.svg'))
    if leftover_fig1:
        errors.append(f'发现 {len(leftover_fig1)} 张未清理旧模板 *-fig1.svg（示例: {leftover_fig1[:3]}）')
    if (out_dir / 'PHY-BASE-0003-si-units.svg').is_file():
        errors.append('发现冗余未引用文件 PHY-BASE-0003-si-units.svg')

    actual_svgs = sorted(p.stem for p in out_dir.glob('*.svg'))
    if actual_svgs != expected_kids:
        extra = sorted(set(actual_svgs) - set(expected_kids))
        missing = sorted(set(expected_kids) - set(actual_svgs))
        errors.append(f'assets/figures/physics/*.svg 与 108 课清单不一致: extra={extra[:5]}, missing={missing[:5]}')

    # 校验 BASE 4 课原有图仍在 assets/diagrams/
    for idx in range(1, 5):
        base_svg = DIAGRAMS_DIR / f'physics-foundations-PHY-BASE-000{idx}.svg'
        if not base_svg.is_file():
            errors.append(f'PHY-BASE-000{idx} 原有配图缺失: {base_svg.relative_to(ROOT)}')

    # 若映射文件已就绪，交叉核对其中的 112 静态图记录
    if MAP_PATH.is_file():
        mapping = json.loads(MAP_PATH.read_text(encoding='utf-8')).get('entries', {})
        for kid in expected_kids:
            entry = mapping.get(kid, {})
            if entry.get('figure_asset') != f'assets/figures/physics/{kid}.svg':
                errors.append(f'{kid}: physics_tiaotiao_map.json 中 figure_asset 未对齐 ({entry.get("figure_asset")!r})')

    if errors:
        print(f'[FAIL] 物理静态配图校验发现 {len(errors)} 处问题:')
        for e in errors[:20]:
            print('  -', e)
        return 1

    print(f'[PASS] 全部 {len(expected_kids)} 张精准静态 SVG + 4 张 BASE 原有图校验通过；0 张旧模板残留。')
    return 0


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser(description='统一调度生成并校验物理 108 张精准静态教学 SVG')
    ap.add_argument('--verify', action='store_true', help='仅校验全部 SVG 完整性、XML 合法性与旧图清理状态')
    args = ap.parse_args()
    if args.verify:
        return verify_all()
    rc = build_all()
    if rc != 0:
        return rc
    return verify_all()


if __name__ == '__main__':
    sys.exit(main())
