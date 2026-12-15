#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tools/physics_tiaotiao_map.py — 高考物理 196 课与外部物理参考知识库的多对多映射与备料工具。

职责：
1. 读取 tools/new_subject_kit/高考物理知识库.json 全部 196 个 PHY-* 知识点，以及
   content/lessons/physics/*.json 已改写状态。
2. 解析由环境变量 `GAOKAO_PHYSICS_SKILL_DIR`（或 `--source-dir` 参数）指定的外部物理参考目录
   下的 concepts/*.md、lessons/*.md 与知识卡（公开版不包含第三方课程映射缓存
   content/physics_tiaotiao_map.json，需自行指定外部目录后运行 `--build` 生成）。
3. 采用「模块学科书册先验 + 高精准手工路由词典 + 别名/核心结论多特征评分」为全部 196 课分配：
   - matched concepts（Top 3–5 篇）与 matched lessons（Top 2–5 讲）
   - 按 196 课全量重构方案（59 动态交互 / 112 精准静态图 / 25 无图）分配 `visual_mode`、`target_section`、`figure_asset`、`interactive_model` 与 `recommended_figure`
   - 经 docs/23 禁用词清洗校验的 recommended_figure 对象
4. 输出结构化映射表 content/physics_tiaotiao_map.json，并提供 --build / --verify / --query CLI。

用法：
    python -X utf8 tools/physics_tiaotiao_map.py --build
    python -X utf8 tools/physics_tiaotiao_map.py --verify
    python -X utf8 tools/physics_tiaotiao_map.py --query PHY-MECH-0013
"""

import argparse
import glob
import json
import os
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PHYSICS_KB_PATH = ROOT / 'tools' / 'new_subject_kit' / '高考物理知识库.json'
LESSONS_PHYSICS_DIR = ROOT / 'content' / 'lessons' / 'physics'
DEFAULT_MAP_PATH = ROOT / 'content' / 'physics_tiaotiao_map.json'
# 注：公开版已移除本机第三方参考库硬编码路径，请通过 GAOKAO_PHYSICS_SKILL_DIR 或 --source-dir 传入。
DEFAULT_TIAOTIAO_DIR = Path(os.environ.get('GAOKAO_PHYSICS_SKILL_DIR', '')) if os.environ.get('GAOKAO_PHYSICS_SKILL_DIR') else None

# docs/23 禁用词（与 tools/check_lessons.py 保持一致），用于净化输出简报与校验图注
FORBIDDEN_WORDS = (
    '名师', '秒杀', '秒判', '排雷', '防坑', '大坑', '绝杀', '必考', '送分',
    '出场即巅峰', '老司机', '黄金母本', '降维打击', '满分秘籍', '直击高考',
    '显然', '易知', '不难看出', '由此可知', '众所周知', '显而易见', '不言而喻', '同理可得',
    '接触', '证据', '独立能力', '来源边界', '练习自愿', '先解释', '题定模型',
    '保真', '冻结', '先修契约', '自足先修', '原题完整示范', '指纹', '门禁',
    'AUTHOR_DRAFT', '不承诺', '不声称', '未经审校', '协作者', '未见题',
    '独立掌握', '闭卷检测', '原创母题', '原创变式', '原创训练题',
    '作答后显示', '工程配置', '启发式安排', 'SR-AI', 'SR-CHEM', 'SR-BIO',
    'SR-CS', 'MATH-SRC',
    '相变阈值', '热力学极限', '算符本征值', '张量代数', '微分流形',
    '科里奥利力', '坡印廷矢量', '麦克斯韦张量', '拉格朗日量', '哈密顿量',
)

# 禁止在图题图注中出现（即使是替换提示也要注意），同时提供温和改写建议
WORD_REPLACEMENT_HINTS = {
    '秒杀': '快速判定 / 直觉切入',
    '秒判': '迅速判断 / 直接比较',
    '排雷': '常见误区辨析',
    '防坑': '易错边界提醒',
    '大坑': '高频误区',
    '绝杀': '关键突破',
    '大招': '核心方法',
    '套路': '通用分析流程',
    '口诀': '记忆要点',
    '显然': '由上式可以直接推出',
    '易知': '根据条件可知',
    '不难看出': '由推导式可以看出',
    '由此可知': '由前面两步联立可得',
    '显而易见': '可以直接观察到',
    '同理可得': '用相同的方法推导可得',
}

# 模块 → 跳跳教材分册先验权重
MODULE_BOOK_WEIGHTS = {
    'BASE': {'bixiu1': 2.2, 'bixiu2': 0.8},
    'MECH': {'bixiu1': 2.0, 'bixiu2': 2.0, 'dongliang': 1.8},
    'EM': {'bixiu3': 2.0, 'dianci': 2.2, 'jiaobian': 2.0},
    'THERM': {'rexue': 3.5},
    'WAVE': {'zhendong': 3.2, 'jixiebo': 3.2},
    'OPT': {'guang': 3.6},
    'MOD': {'jindai': 3.6},
    'EXP': {'bixiu1': 1.4, 'bixiu2': 1.4, 'bixiu3': 1.6, 'rexue': 1.2, 'zhendong': 1.2, 'guang': 1.2, 'jiaobian': 1.2},
    'SYN': {'bixiu1': 1.5, 'bixiu2': 1.5, 'bixiu3': 1.5, 'dongliang': 2.0, 'dianci': 2.0},
}

# 人工核定优先 Concept Slugs（保证每一个核心/高频考点都 100% 对准）
CURATED_CONCEPTS = {
    'PHY-BASE-0001': ['particle-model', 'reference-frame'],
    'PHY-BASE-0002': ['vector-scalar', 'orthogonal-decomposition'],
    'PHY-BASE-0003': ['units-dimensions', 'significant-figures-rounding'],
    'PHY-BASE-0004': ['xt-graph-basics', 'vt-graph-basics', 'xt-graph-advanced', 'vt-graph-advanced'],
    'PHY-BASE-0005': ['system-internal-external-force', 'dynamics-framework', 'energy-conservation'],
    'PHY-MECH-0001': ['displacement-distance', 'velocity-four-types', 'multi-segment-average-velocity'],
    'PHY-MECH-0002': ['acceleration', 'velocity-four-types', 'xt-graph-basics'],
    'PHY-MECH-0003': ['uniformly-accelerated-motion', 'braking', 'average-velocity-method', 'zero-v0-model'],
    'PHY-MECH-0004': ['vt-graph-basics', 'vt-graph-advanced', 'displacement-difference', 'xt-graph-advanced'],
    'PHY-MECH-0005': ['free-fall', 'vertical-throw-up'],
    'PHY-MECH-0006': ['chase-meet', 'vt-graph-advanced'],
    'PHY-MECH-0007': ['force-analysis-order', 'elastic-force', 'gravity-center'],
    'PHY-MECH-0008': ['elastic-force', 'hookes-law-series-parallel', 'spring-mutation'],
    'PHY-MECH-0009': ['friction-direction', 'friction-magnitude-calculation', 'inclined-plane-friction'],
    'PHY-MECH-0010': ['orthogonal-decomposition', 'static-equilibrium', 'force-triangle'],
    'PHY-MECH-0011': ['dynamic-equilibrium', 'force-triangle', 'critical-equilibrium'],
    'PHY-MECH-0012': ['newtons-first-law', 'newtons-third-law'],
    'PHY-MECH-0013': ['newtons-second-law', 'dynamics-framework', 'overall-isolation-method'],
    'PHY-MECH-0014': ['overall-isolation-method', 'connected-bodies', 'system-internal-external-force'],
    'PHY-MECH-0015': ['overweight-weightlessness', 'spring-scale-reading'],
    'PHY-MECH-0016': ['instantaneous-acceleration', 'spring-mutation'],
    'PHY-MECH-0017': ['curvilinear-motion-condition', 'motion-composition-decomposition'],
    'PHY-MECH-0018': ['boat-crossing', 'motion-composition-decomposition'],
    'PHY-MECH-0019': ['associated-velocity', 'motion-composition-decomposition'],
    'PHY-MECH-0020': ['projectile-motion', 'projectile-angle-relation'],
    'PHY-MECH-0021': ['projectile-on-incline', 'oblique-projectile'],
    'PHY-MECH-0022': ['circular-kinematics', 'transmission-devices'],
    'PHY-MECH-0023': ['centripetal-force', 'conical-pendulum', 'horizontal-circular-models'],
    'PHY-MECH-0024': ['vertical-circular-motion', 'circular-multi-solution'],
    'PHY-MECH-0025': ['universal-gravitation-law', 'gravity-height-relation', 'cut-fill-shell'],
    'PHY-MECH-0026': ['satellite-orbit-comparison', 'celestial-mass-density'],
    'PHY-MECH-0027': ['keplers-laws', 'cosmic-velocity'],
    'PHY-MECH-0028': ['geostationary-satellite', 'equator-gravity-centripetal'],
    'PHY-MECH-0029': ['orbit-transfer', 'cosmic-velocity', 'satellite-energy'],
    'PHY-MECH-0030': ['binary-star', 'lagrange-multi-star'],
    'PHY-MECH-0031': ['work-definition', 'variable-force-work'],
    'PHY-MECH-0032': ['power-average-instantaneous'],
    'PHY-MECH-0033': ['vehicle-startup'],
    'PHY-MECH-0034': ['kinetic-energy-theorem', 'ek-x-graph', 'multi-process-kinetic-theorem'],
    'PHY-MECH-0035': ['gravitational-potential-energy', 'work-of-conservative-force'],
    'PHY-MECH-0036': ['elastic-potential-energy', 'ball-on-spring'],
    'PHY-MECH-0037': ['mechanical-energy-conservation', 'mechanical-energy-judgement'],
    'PHY-MECH-0038': ['friction-work-heat', 'conveyor-belt', 'board-block'],
    'PHY-MECH-0039': ['energy-conservation', 'work-energy-relationship'],
    'PHY-MECH-0040': ['momentum-impulse', 'momentum-vector-change'],
    'PHY-MECH-0041': ['momentum-theorem', 'fall-cushion', 'fluid-impact-momentum'],
    'PHY-MECH-0042': ['momentum-conservation', 'one-direction-momentum-conservation'],
    'PHY-MECH-0043': ['collision', 'elastic-collision-formulas', 'collision-possibility'],
    'PHY-MECH-0044': ['collision', 'bullet-block', 'arc-track'],
    'PHY-MECH-0045': ['recoil-explosion', 'man-boat-model'],
    'PHY-MECH-0046': ['spring-two-blocks', 'board-block'],
    'PHY-EM-0001': ['charge-elementary-charge', 'electrification-electroscope'],
    'PHY-EM-0002': ['coulombs-law', 'coulomb-force-equilibrium'],
    'PHY-EM-0003': ['electric-field-strength', 'field-superposition', 'cut-and-fill-method'],
    'PHY-EM-0004': ['electric-field-lines', 'equal-charges-field', 'electric-field-concept-map'],
    'PHY-EM-0005': ['electric-potential', 'electric-potential-energy'],
    'PHY-EM-0006': ['potential-difference', 'electric-field-work'],
    'PHY-EM-0007': ['equipotential-surface', 'uniform-field-u-ed'],
    'PHY-EM-0008': ['electric-field-graphs'],
    'PHY-EM-0009': ['electrostatic-equilibrium'],
    'PHY-EM-0010': ['capacitor', 'parallel-plate-capacitor'],
    'PHY-EM-0011': ['capacitor-dynamic-analysis'],
    'PHY-EM-0012': ['capacitor', 'capacitor-in-circuit'],
    'PHY-EM-0013': ['particle-acceleration-deflection-efield'],
    'PHY-EM-0014': ['particle-acceleration-deflection-efield', 'oscilloscope-efield'],
    'PHY-EM-0015': ['electric-gravity-combined-field', 'electric-pendulum'],
    'PHY-EM-0016': ['electric-current'],
    'PHY-EM-0017': ['ohms-law-resistance', 'resistivity'],
    'PHY-EM-0018': ['ohms-law-resistance', 'volt-ampere-characteristic'],
    'PHY-EM-0019': ['series-parallel-circuit'],
    'PHY-EM-0020': ['closed-circuit-ohms-law'],
    'PHY-EM-0021': ['electric-power-motor'],
    'PHY-EM-0022': ['source-output-power-efficiency'],
    'PHY-EM-0023': ['dynamic-circuit-analysis'],
    'PHY-EM-0024': ['capacitor-in-circuit'],
    'PHY-EM-0025': ['meter-modification', 'ammeter-internal-external'],
    'PHY-EM-0026': ['circuit-fault-analysis'],
    'PHY-EM-0027': ['magnetic-field-lines', 'amperes-rule'],
    'PHY-EM-0028': ['ampere-force-left-hand-rule', 'ampere-force-mechanics'],
    'PHY-EM-0029': ['lorentz-force'],
    'PHY-EM-0030': ['charged-particle-circular-motion', 'consider-gravity-or-not'],
    'PHY-EM-0031': ['chord-length-formula', 'scaling-rotating-circle', 'magnetic-boundary-circle'],
    'PHY-EM-0032': ['velocity-selector', 'magnetohydrodynamic-hall'],
    'PHY-EM-0033': ['mass-spectrometer', 'charged-particle-circular-motion'],
    'PHY-EM-0034': ['cyclotron'],
    'PHY-EM-0035': ['electric-then-magnetic-field', 'three-field-combination'],
    'PHY-EM-0036': ['magnetic-flux', 'bar-magnet-flux'],
    'PHY-EM-0037': ['lenzs-law', 'right-hand-rule-induction'],
    'PHY-EM-0038': ['faraday-law', 'motional-emf-blv'],
    'PHY-EM-0039': ['emi-circuit', 'effective-cutting-length'],
    'PHY-EM-0040': ['rotating-rod-emf', 'effective-cutting-length'],
    'PHY-EM-0041': ['charge-flux-relation', 'ampere-impulse-qbl'],
    'PHY-EM-0042': ['emi-one-click-three', 'constant-force-single-rod', 'ampere-work-joule-heat'],
    'PHY-EM-0043': ['ac-generation-expression', 'ac-graphs'],
    'PHY-EM-0044': ['ac-four-values', 'effective-value'],
    'PHY-EM-0045': ['ideal-transformer', 'autotransformer'],
    'PHY-EM-0046': ['long-distance-power-transmission'],
    'PHY-EM-0047': ['self-induction'],
    'PHY-EM-0048': ['eddy-current', 'electromagnetic-damping'],
    'PHY-EM-0049': ['lc-oscillation'],
    'PHY-EM-0050': ['em-spectrum', 'em-waves'],
    'PHY-EM-0051': ['sensor-principles'],
    'PHY-EM-0052': ['inductor-capacitor-ac'],
    'PHY-THERM-0001': ['molecular-estimation', 'avogadro-number'],
    'PHY-THERM-0002': ['diffusion-brownian-motion'],
    'PHY-THERM-0003': ['intermolecular-force-potential'],
    'PHY-THERM-0004': ['temperature-internal-energy'],
    'PHY-THERM-0005': ['first-law-thermodynamics', 'temperature-internal-energy'],
    'PHY-THERM-0006': ['gas-pressure-microscopic'],
    'PHY-THERM-0007': ['ideal-gas-state-equation'],
    'PHY-THERM-0008': ['isothermal-boyle-law', 'gas-graphs'],
    'PHY-THERM-0009': ['isochoric-isobaric-laws', 'gas-graphs'],
    'PHY-THERM-0010': ['isochoric-isobaric-laws', 'gas-graphs'],
    'PHY-THERM-0011': ['gas-graphs', 'p-v-t-graph-comparison'],
    'PHY-THERM-0012': ['cylinder-three-steps', 'cylinder-liquid-column', 'double-cylinder'],
    'PHY-THERM-0013': ['first-law-thermodynamics'],
    'PHY-THERM-0014': ['first-law-thermodynamics', 'gas-cycle-pv-work'],
    'PHY-THERM-0015': ['second-law-thermodynamics'],
    'PHY-THERM-0016': ['crystal-amorphous'],
    'PHY-THERM-0017': ['surface-tension-wetting-capillary'],
    'PHY-THERM-0018': ['saturated-vapor-humidity'],
    'PHY-WAVE-0001': ['shm-restoring-force', 'shm-kinematics'],
    'PHY-WAVE-0002': ['shm-equation-graph'],
    'PHY-WAVE-0003': ['shm-energy-symmetry'],
    'PHY-WAVE-0004': ['spring-oscillator-period'],
    'PHY-WAVE-0005': ['simple-pendulum', 'equivalent-pendulum'],
    'PHY-WAVE-0006': ['damped-forced-resonance'],
    'PHY-WAVE-0007': ['mechanical-wave-basics'],
    'PHY-WAVE-0008': ['wave-speed-wavelength-frequency'],
    'PHY-WAVE-0009': ['wave-vibration-graph-conversion'],
    'PHY-WAVE-0010': ['wave-multi-solution'],
    'PHY-WAVE-0011': ['wave-interference-superposition'],
    'PHY-WAVE-0012': ['standing-wave-resonance'],
    'PHY-WAVE-0013': ['wave-diffraction'],
    'PHY-WAVE-0014': ['doppler-effect'],
    'PHY-WAVE-0015': ['mechanical-wave-basics', 'wave-interference-superposition'],
    'PHY-OPT-0001': ['reflection-refraction-law'],
    'PHY-OPT-0002': ['reflection-refraction-law', 'parallel-glass-plate'],
    'PHY-OPT-0003': ['total-internal-reflection', 'circle-sphere-optics', 'prism-optics'],
    'PHY-OPT-0004': ['parallel-glass-plate'],
    'PHY-OPT-0005': ['dispersion', 'prism-optics'],
    'PHY-OPT-0006': ['double-slit-interference'],
    'PHY-OPT-0007': ['thin-film-interference'],
    'PHY-OPT-0008': ['diffraction'],
    'PHY-OPT-0009': ['light-polarization'],
    'PHY-OPT-0010': ['laser-applications'],
    'PHY-MOD-0001': ['energy-quantum-photon', 'blackbody-radiation'],
    'PHY-MOD-0002': ['photoelectric-effect'],
    'PHY-MOD-0003': ['photoelectric-effect', 'photoelectric-graphs'],
    'PHY-MOD-0004': ['compton-effect-wave-particle', 'energy-quantum-photon'],
    'PHY-MOD-0005': ['de-broglie-wave', 'compton-effect-wave-particle'],
    'PHY-MOD-0006': ['atomic-physics-history', 'rutherford-scattering'],
    'PHY-MOD-0007': ['bohr-model', 'atomic-spectrum'],
    'PHY-MOD-0008': ['energy-level-transition', 'bohr-model'],
    'PHY-MOD-0009': ['nuclear-decay-radiation'],
    'PHY-MOD-0010': ['nuclear-reaction-equations', 'decay-count'],
    'PHY-MOD-0011': ['half-life'],
    'PHY-MOD-0012': ['binding-energy', 'mass-energy-equation'],
    'PHY-MOD-0013': ['nuclear-fission-fusion', 'binding-energy'],
    'PHY-MOD-0014': ['mass-energy-equation', 'nuclear-reaction-equations'],
    'PHY-MOD-0015': ['atomic-physics-history', 'nuclear-decay-radiation'],
    'PHY-MOD-0016': ['doppler-effect', 'atomic-spectrum'],
    'PHY-EXP-0001': ['significant-figures-rounding', 'experimental-error'],
    'PHY-EXP-0002': ['vernier-caliper-micrometer'],
    'PHY-EXP-0003': ['vernier-caliper-micrometer'],
    'PHY-EXP-0004': ['ticker-tape-photogate', 'displacement-difference'],
    'PHY-EXP-0005': ['hookes-law-experiment'],
    'PHY-EXP-0006': ['force-parallelogram-experiment'],
    'PHY-EXP-0007': ['a-f-m-experiment'],
    'PHY-EXP-0008': ['work-kinetic-energy-experiment'],
    'PHY-EXP-0009': ['mechanical-energy-experiment'],
    'PHY-EXP-0010': ['momentum-conservation-experiment'],
    'PHY-EXP-0011': ['projectile-experiment'],
    'PHY-EXP-0012': ['simple-pendulum-g-experiment'],
    'PHY-EXP-0013': ['refractive-index-experiment'],
    'PHY-EXP-0014': ['double-slit-wavelength-experiment'],
    'PHY-EXP-0015': ['wire-resistivity-experiment', 'ammeter-internal-external'],
    'PHY-EXP-0016': ['volt-ampere-characteristic', 'ammeter-internal-external', 'voltage-divider-current-limiter'],
    'PHY-EXP-0017': ['emf-internal-resistance-experiment'],
    'PHY-EXP-0018': ['multimeter-ohmmeter'],
    'PHY-EXP-0019': ['gas-isothermal-experiment'],
    'PHY-EXP-0020': ['oil-film-experiment'],
    'PHY-EXP-0021': ['capacitor-charge-discharge-experiment'],
    'PHY-EXP-0022': ['lenzs-law'],
    'PHY-EXP-0023': ['sensor-principles'],
    'PHY-EXP-0024': ['half-deflection-meter-resistance'],
    'PHY-EXP-0025': ['centripetal-force-experiment'],
    'PHY-EXP-0026': ['ideal-transformer'],
    'PHY-SYN-0001': ['board-block', 'chase-meet', 'friction-work-heat'],
    'PHY-SYN-0002': ['conveyor-belt', 'friction-work-heat'],
    'PHY-SYN-0003': ['ball-on-spring', 'spring-mutation', 'mechanical-energy-conservation'],
    'PHY-SYN-0004': ['collision', 'vertical-circular-motion', 'arc-track'],
    'PHY-SYN-0005': ['dual-rod', 'emi-one-click-three', 'ampere-work-joule-heat'],
    'PHY-SYN-0006': ['capacitor-dynamic-analysis', 'electric-field-work'],
    'PHY-SYN-0007': ['electric-then-magnetic-field', 'scaling-rotating-circle', 'mass-spectrometer'],
    'PHY-SYN-0008': ['inclined-plane-friction', 'dynamic-equilibrium', 'critical-equilibrium'],
}

# 21 大可交互物理模型目录与适用路由（12 个既有 + 激活 spring-oscillator + 8 个新建）
INTERACTIVE_MODEL_SPECS = {
    'kinematics-xt-vt': '运动学 x-t / v-t / h-t 图像、单车刹车与追及相遇动态模拟器',
    'force-equilibrium': '共点力平衡、斜面摩擦双向临界与动态矢量圆模拟器',
    'board-block': '牛顿定律滑块木板相对滑移与摩擦生热动态模拟器',
    'conveyor-belt': '水平与倾斜传送带共速、划痕与能量账本动态模拟器',
    'projectile-incline': '平抛运动轨迹、中点推论与斜面落点几何约束模拟器',
    'vertical-circle-orbit': '竖直圆周轻绳与轻杆临界脱轨对比模拟器',
    'momentum-collision': '一维弹性与非弹性碰撞动量能量动态模拟器',
    'electric-field-capacitor': '平行板电容器恒压与恒电荷动态因果分析模拟器',
    'magnetic-circle': '匀强与有界磁场放缩圆、旋转圆及回旋加速器模拟器',
    'emi-rod': '电磁感应单双棒切割、动量守恒与焦耳热分配模拟器',
    'ac-transformer': '正弦交变电流产生与理想变压器负载因果链模拟器',
    'wave-optics-gas': '机械横波传播、气体等温压缩、光学全反射与玻尔能级模拟器',
    'spring-oscillator': '弹簧振子简谐运动、回复力与机械能守恒实时模拟器',
    'satellite-orbit': '天体圆轨道、开普勒椭圆、霍曼变轨与双星系统模拟器',
    'dc-circuit': '闭合电路 U-I 外特性、输出功率极值、动态电路与分压限流模拟器',
    'river-boat': '小船渡河合速度轨迹、最短时间与矢量圆最短航程模拟器',
    'efield-deflection': '示波管先加速后偏转类平抛轨迹与中点射出定理模拟器',
    'simple-pendulum': '单摆周期规律、回复力矢量与 T²-L 测重力加速度模拟器',
    'wave-vibration-link': '波动图像 y-x 与质点振动图像 y-t 上下联动互转模拟器',
    'photoelectric-effect': '光电效应 I-U 伏安特性曲线与 Ek_max-ν 逸出功图像模拟器',
    'nuclear-decay': '半衰期指数衰减曲线与大/少样本核团随机涨落对比模拟器',
}

# 59 节动态交互模型课精确配置：kid -> (target_section, model, variant, params, title, guide_hint)
DYNAMIC_MODEL_ASSIGNMENTS = {
    'PHY-MECH-0003': (1, 'kinematics-xt-vt', 'braking', {'a1': -4, 'v0': 20, 'tMax': 8}, '单车刹车停止分段与 v-t 面积交互模拟', '调节初速度 v₀ 与减速度 a₁，观察速度减至零后停稳不倒车，并对照 v-t 图像阴影面积与停车时间。'),
    'PHY-MECH-0005': (1, 'kinematics-xt-vt', 'vertical', {'v0': 20, 'g': 10}, '自由落体与竖直上抛对称性交互模拟', '调节竖直上抛初速度 v₀ 与重力加速度 g，观察上升与下落阶段对称性以及最高点 v=0、a=g 的变化。'),
    'PHY-MECH-0006': (2, 'kinematics-xt-vt', 'chase', {'v1': 12, 'a1': 0, 'v2': 2, 'a2': 3, 'd0': 15}, '双车追及相遇与 v-t 面积差交互模拟', '调节两车初速度、加速度与初始间距 d₀，观察共速时刻与 v-t 图像阴影面积差如何决定追及结果。'),
    'PHY-MECH-0009': (1, 'force-equilibrium', 'incline', {'theta': 30, 'mu': 0.45, 'push': 0}, '斜面静摩擦与滑动摩擦临界切换模拟', '调节斜面倾角 θ 与动摩擦因数 μ，观察静摩擦力随重力分力增大直至达到最大静摩擦并切换为滑动摩擦的过程。'),
    'PHY-MECH-0010': (2, 'force-equilibrium', 'dynamic-triangle', {'alpha': 35, 'gLoad': 40}, '三力闭合矢量三角形与正交分解交互模拟', '调节拉力方位角 α 与载荷重力，观察三力首尾相接构成的闭合矢量三角形与正交分量变化。'),
    'PHY-MECH-0011': (0, 'force-equilibrium', 'dynamic-triangle', {'alpha': 55, 'gLoad': 40}, '动态平衡矢量圆与最小拉力交互模拟', '拖动转角 α 滑块观察动态拉力矢量端点的轨迹，验证当 F 与另一分力垂直时拉力取极小值。'),
    'PHY-MECH-0018': (2, 'river-boat', 'shortest-path', {'vBoat': 5, 'vWater': 4, 'theta': 90, 'width': 120, 'mode': 'time'}, '小船渡河最短时间与矢量圆最短航程模拟', '切换最短时间与最短航程模式并调节船速、水速与船头偏角，观察合速度箭头、渡河轨迹与矢量圆切线判据。'),
    'PHY-MECH-0020': (1, 'projectile-incline', 'horizontal', {'incline': 0, 'v0': 14, 'h': 45, 'theta': 0}, '平抛运动轨迹与速度位移偏角关系模拟', '调节平抛初速度 v₀ 与下落高度 h，验证任一时刻速度反向延长线过水平位移中点且 tanα = 2tanβ。'),
    'PHY-MECH-0021': (1, 'projectile-incline', 'incline', {'incline': 1, 'v0': 12, 'theta': 30, 'h': 35}, '斜面平抛落点几何约束交互模拟', '调节斜面倾角 θ 与初速度 v₀，观察落点位置如何受斜面位移偏角约束并查看垂直斜面方向的分解量。'),
    'PHY-MECH-0024': (2, 'vertical-circle-orbit', 'rod', {'mode': 1, 'vBottom': 6.5, 'r': 1.0}, '竖直圆周轻杆双向约束过顶与力翻转模拟', '调节最低点初速度 vBottom 与半径 r，观察轻杆模型在最高点速度可为零及弹力由支持力翻转为拉力的临界。'),
    'PHY-MECH-0026': (0, 'satellite-orbit', 'circular', {'mode': 'circular', 'r1': 1.2, 'r2': 2.2}, '高低圆轨道卫星运行参量对比交互模拟', '调节内外圆轨道半径 r₁ 与 r₂，实时对比两颗卫星的线速度、角速度、向心加速度与周期大小关系。'),
    'PHY-MECH-0027': (0, 'satellite-orbit', 'kepler', {'mode': 'kepler', 'e': 0.55, 'a': 2.0}, '开普勒椭圆轨道变速与等面积扫掠模拟', '调节椭圆偏心率 e 与半长轴 a，观察卫星在近地点加速、远地点减速及相等时间扫掠相等面积的规律。'),
    'PHY-MECH-0029': (0, 'satellite-orbit', 'transfer', {'mode': 'transfer', 'dv': 0.4}, '霍曼椭圆变轨与点火加速阈值交互模拟', '调节近地点火速度增量 dv，观察卫星由低圆轨切入椭圆转移轨道并再次点火进入高圆轨或达到逃逸的过程。'),
    'PHY-MECH-0030': (1, 'satellite-orbit', 'binary', {'mode': 'binary', 'mRatio': 2.5}, '双星系统绕共同质心圆周运动交互模拟', '调节双星质量比 mRatio，观察两颗星体以相同周期绕共同质心旋转及轨道半径与质量成反比的几何关系。'),
    'PHY-MECH-0038': (2, 'conveyor-belt', 'horizontal', {'vBelt': 6, 'vBlock': 0, 'mu': 0.25, 'len': 10}, '水平传送带共速过程与相对划痕能量模拟', '调节带速 vBelt、物块初速与动摩擦因数 μ，观察相对滑移划痕长度、摩擦生热 Q 与电动机额外消耗电能。'),
    'PHY-MECH-0043': (2, 'momentum-collision', 'elastic', {'m1': 2, 'v1': 6, 'm2': 4, 'v2': 0, 'e': 1.0}, '一维弹性碰撞与等质量速度交换模拟', '调节两球质量比 m₁/m₂ 与初速度，观察弹性碰撞（e=1）前后总动量与总动能均守恒及等质量时的速度交换。'),
    'PHY-MECH-0044': (0, 'momentum-collision', 'inelastic', {'m1': 2, 'v1': 6, 'm2': 4, 'v2': 0, 'e': 0.0}, '完全非弹性碰撞粘连与最大动能损失模拟', '调节质量与初速度对比恢复系数 e=0 情形，观察两物块共速粘连后的共同速度与系统机械能损失最大值。'),
    'PHY-EM-0010': (1, 'electric-field-capacitor', 'capacitor', {'connected': 1, 'd': 2, 'area': 1, 'er': 1}, '平行板电容器电容决定式动态交互模拟', '调节极板间距 d、正对面积 S 与相对介电常数 εr，实时观察电容 C 随几何与介质参量的倍率变化。'),
    'PHY-EM-0011': (1, 'electric-field-capacitor', 'capacitor', {'connected': 1, 'd': 2, 'area': 1, 'er': 2}, '电容器接电源恒压与断电源恒电荷对比模拟', '切换接电源（恒 U）与断电源（恒 Q）状态并调节板距 d，验证断电源只改板距时板间电场强度 E 保持不变。'),
    'PHY-EM-0014': (2, 'efield-deflection', 'crt', {'U1': 400, 'U2': 120, 'L': 8, 'd': 4, 'D': 10}, '示波管先加速后偏转及荧光屏位移交互模拟', '调节加速电压 U₁、偏转电压 U₂ 与极板尺寸，观察粒子轨迹、末速度反向延长线交极板中点及荧光屏偏转量。'),
    'PHY-EM-0020': (2, 'dc-circuit', 'ui', {'mode': 'ui', 'E': 6, 'r': 1.5, 'R': 4.5}, '闭合电路欧姆定律与电源 U-I 外特性模拟', '调节外电阻 R 与电动势 E、内阻 r，观察干路电流与路端电压如何沿 U=E-Ir 直线移动并读取截距与斜率。'),
    'PHY-EM-0022': (0, 'dc-circuit', 'power', {'mode': 'power', 'E': 6, 'r': 2.0, 'R': 2.0}, '电源输出功率极大值与效率演化交互模拟', '连续调节外电阻 R，观察 P出-R 抛物线在 R=r 处取得极大值，并对照此时电源效率 η=50% 的规律。'),
    'PHY-EM-0023': (0, 'dc-circuit', 'dynamic', {'mode': 'dynamic', 'E': 6, 'r': 1.0, 'R': 4.0, 'slider': 50}, '动态电路滑片调节与 |ΔU/ΔI|=r 验证模拟', '拖动变阻器滑片 slider 观察各支路电表示数联动，并验证定值电阻与电源内阻对应的 |ΔU/ΔI| 比值关系。'),
    'PHY-EM-0030': (0, 'magnetic-circle', 'unbounded', {'mode': 'unbounded', 'v': 6, 'B': 1.0, 'width': 20}, '匀强磁场中带电粒子完整匀速圆周运动模拟', '调节粒子速率 v 与磁感应强度 B，观察洛伦兹力充当向心力时的轨道半径 r=mv/(qB) 与周期特性。'),
    'PHY-EM-0031': (2, 'magnetic-circle', 'bounded', {'mode': 'scaling', 'v': 6, 'B': 1.0, 'width': 7}, '有界磁场放缩圆、旋转圆与穿出临界模拟', '调节磁感应强度、粒子速率与磁场宽度，观察粒子轨迹与边界相切的临界条件及偏向角、飞行时间。'),
    'PHY-EM-0034': (1, 'magnetic-circle', 'cyclotron', {'mode': 'cyclotron', 'U': 2, 'B': 1.2, 'Rmax': 100}, '回旋加速器 D 形盒窄缝交替加速与最大动能模拟', '调节加速电压 U、磁感应强度 B 与盒半径 Rmax，观察每次过缝加速后轨道半径递增及最大出射动能的决定因素。'),
    'PHY-EM-0042': (1, 'emi-rod', 'single', {'double': 0, 'B': 1.0, 'L': 1.0, 'R1': 2.0, 'v0': 8.0}, '单导体棒切割磁感线阻尼减速至终端速度模拟', '调节磁感应强度 B、电阻 R₁ 与初速度 v₀，观察感应电流与安培阻力联动变化直至棒达到稳定速度的过程。'),
    'PHY-EM-0043': (1, 'ac-transformer', 'generator', {'mode': 'generator', 'omega': 2, 'B': 1.0}, '正弦交变电流线圈旋转与中性面相位同步模拟', '调节线圈角速度 ω 与磁感应强度 B，观察线圈经过中性面与平行磁感线位置时感应电动势 u(t) 的瞬时相位。'),
    'PHY-EM-0045': (1, 'ac-transformer', 'transformer', {'mode': 'transformer', 'U1': 220, 'nRatio': 5, 'Rload': 20}, '理想变压器变压关系与负载决定电流模拟', '调节原边电压 U₁、匝数比 nRatio 与副边负载电阻 Rload，观察 U₂ 先由匝数比决定、I₂ 由负载决定再反推 I₁ 的因果链。'),
    'PHY-THERM-0008': (0, 'wave-optics-gas', 'gas', {'process': 1, 'p0': 100, 'v0': 4}, '理想气体等温变化与玻意耳定律交互模拟', '调节活塞体积或压强，保持温度不变，观察气体分子碰撞频率与 p-V 等温双曲线的同步变化。'),
    'PHY-WAVE-0001': (1, 'spring-oscillator', 'shm', {'k': 25, 'm': 1.0, 'amp': 1.2}, '弹簧振子简谐运动平衡位置与回复力模拟', '调节劲度系数 k、质量 m 与振幅，观察振子在平衡位置两侧往复运动时回复力 F=-kx 的大小与方向翻转。'),
    'PHY-WAVE-0002': (1, 'spring-oscillator', 'shm', {'k': 25, 'm': 1.0, 'amp': 1.2}, '简谐运动振幅、周期与 x-t 曲线交互模拟', '调节振幅与 k、m 参量，观察正弦型 x-t 振动曲线同步展开，区分全振动周期与路程累计规律。'),
    'PHY-WAVE-0003': (2, 'spring-oscillator', 'shm', {'k': 25, 'm': 1.0, 'amp': 1.2}, '弹簧振子动能与弹性势能守恒转化实时模拟', '播放并单步暂停弹簧振子运动，观察经过平衡位置与最大位移处时动能 Ek 与弹性势能 Ep 的实时柱状条交换。'),
    'PHY-WAVE-0004': (0, 'spring-oscillator', 'shm', {'k': 25, 'm': 1.0, 'amp': 1.2}, '弹簧振子固有周期与振幅无关性验证模拟', '分别改变振幅与 k、m，验证固有周期 T=2π√(m/k) 仅由振子自身决定而与振幅无关，总能量随振幅平方增大。'),
    'PHY-WAVE-0005': (1, 'simple-pendulum', 'period', {'L': 1.0, 'g': 9.8, 'theta0': 8, 'missRadius': 0}, '单摆小角度摆动、回复力与周期公式交互模拟', '调节摆长 L、重力加速度 g 与偏角 θ₀，观察切向回复力分力与绳拉力矢量的实时变化及周期读取。'),
    'PHY-WAVE-0007': (2, 'wave-optics-gas', 'wave', {'process': 0, 'lam': 4, 'freq': 1.0}, '机械横波传播与质点原地上下振动对比模拟', '播放横波向右行进动画并盯住红色标记质点，验证波形向前平移而各质点仅在平衡位置附近上下振动。'),
    'PHY-WAVE-0008': (1, 'wave-optics-gas', 'wave', {'process': 0, 'lam': 5, 'freq': 1.5}, '机械波波长、频率与波速 v=λf 交互模拟', '调节波长 λ 与波源频率 f，观察波峰传播间距变化并验证波速、波长与频率三者定量关系。'),
    'PHY-WAVE-0009': (2, 'wave-vibration-link', 'link', {'lam': 4, 'T': 2.0, 'dir': 1, 'xP': 1.0}, '波动图像 y-x 与振动图像 y-t 上下联动互转模拟', '拖动选定质点位置 xP 并切换波传播方向，对照上方 y-x 波形与下方同步绘制的该质点 y-t 振动曲线。'),
    'PHY-OPT-0002': (0, 'wave-optics-gas', 'optics', {'process': 2, 'nAngle': 25, 'nRef': 1.5}, '光从介质射入空气折射角演化交互模拟', '从较小入射角开始逐步增大入射角滑块，观察折射光线如何远离法线偏折并在接近临界角时亮度减弱。'),
    'PHY-OPT-0003': (0, 'wave-optics-gas', 'optics', {'process': 2, 'nAngle': 45, 'nRef': 1.5}, '全反射临界角与折射光消失跳变交互模拟', '在临界角（约 41.8°）前后微调入射角与折射率，观察超过临界角后折射光线消失并发生全反射的跳变。'),
    'PHY-MOD-0002': (2, 'photoelectric-effect', 'iu', {'mode': 'iu', 'intensity': 60, 'nu': 8.0, 'Uak': 2.0, 'W0': 2.2}, '光电效应 I-U 伏安曲线与饱和电流、遏止电压模拟', '分别调节光强、入射光频率 ν 与外加电压 U_AK，观察饱和光电流随光强变化以及遏止电压只取决于频率与金属的规律。'),
    'PHY-MOD-0003': (1, 'photoelectric-effect', 'ek', {'mode': 'ek', 'nu': 8.5, 'W0': 2.2}, '爱因斯坦光电方程 Ek_max-ν 平行直线图像模拟', '切换不同阴极金属的逸出功 W₀，观察两条 Ek_max-ν 直线斜率恒等于普朗克常量 h 而纵截距为 -W₀。'),
    'PHY-MOD-0007': (1, 'wave-optics-gas', 'quantum', {'process': 3, 'nLevel': 3}, '氢原子玻尔定态能级与光子跃迁交互模拟', '切换激发态能级与跃迁方向，观察能级差与吸收或辐射光子能量 hν=Em-En 的对应关系。'),
    'PHY-MOD-0008': (0, 'wave-optics-gas', 'quantum', {'process': 3, 'nLevel': 4}, '不同激发态氢原子谱线计数与电离跃迁模拟', '改变初态能级 n=2..5，对比单个原子向下跃迁与一群原子向下跃迁所能辐射出的不同频率谱线条数。'),
    'PHY-MOD-0011': (2, 'nuclear-decay', 'decay', {'halfLife': 2.0, 'n0': 400, 'tElapsed': 2.0}, '半衰期指数衰减与大/少样本统计涨落对比模拟', '切换大样本（400 核）与少样本（20 核）并推进半衰期数，对比左侧核团衰变网格与右侧理论指数衰减曲线的统计涨落。'),
    'PHY-EXP-0006': (2, 'force-equilibrium', 'dynamic-triangle', {'alpha': 45, 'gLoad': 40}, '验证力的平行四边形定则与闭合矢量三角形模拟', '调节夹角与分力角度，对比平行四边形作图合成与闭合矢量三角形法，观察作图误差对合力偏差的影响。'),
    'PHY-EXP-0011': (1, 'projectile-incline', 'horizontal', {'incline': 0, 'v0': 10, 'h': 45, 'theta': 0}, '探究平抛运动轨迹与反求初速度交互模拟', '调节初速度 v₀ 与下落高度 h，对比实验轨迹上各等时间点对应的竖直落差比例与水平等距特性。'),
    'PHY-EXP-0012': (2, 'simple-pendulum', 'lab', {'L': 1.0, 'g': 9.8, 'theta0': 5, 'missRadius': 1}, '单摆测重力加速度与漏加球半径偏置图像模拟', '开启或关闭“漏加小球半径”偏置开关并改变摆长 L，观察 T²-L 图像斜率测 g 不受常数偏置影响的原因。'),
    'PHY-EXP-0016': (1, 'dc-circuit', 'divider', {'mode': 'divider', 'E': 6, 'Rload': 10, 'Rslide': 10, 'slider': 50}, '滑动变阻器分压接法与限流接法调节范围对比模拟', '切换分压与限流接法并拖动滑片，观察电压表与电流表的可调范围起点（分压可从零起步）与非线性调节特征。'),
    'PHY-EXP-0017': (0, 'dc-circuit', 'ui', {'mode': 'ui', 'E': 3.0, 'r': 1.2, 'R': 5.0}, '伏安法测电源电动势与内阻 U-I 直线拟合模拟', '调节外电阻采集多组路端电压与干路电流数据，观察 U-I 拟合直线的纵截距 E 与斜率绝对值 r。'),
    'PHY-EXP-0019': (0, 'wave-optics-gas', 'gas', {'process': 1, 'p0': 100, 'v0': 5}, '注射器探究气体等温变化 p-V 双曲线实验模拟', '缓慢推拉注射器活塞改变封闭空气柱体积，观察等温条件下压强随体积变化的反比双曲线轨迹。'),
    'PHY-EXP-0026': (1, 'ac-transformer', 'transformer', {'mode': 'transformer', 'U1': 12, 'nRatio': 2, 'Rload': 20}, '探究变压器原副线圈匝数与电压比实验模拟', '调节原副线圈匝数比 nRatio 与输入交流电压 U₁，对比理想空载电压比 U₁/U₂=n₁/n₂ 规律与铁芯损耗原因。'),
    'PHY-SYN-0001': (1, 'board-block', 'board-block', {'mA': 2, 'mB': 4, 'v0': 8, 'mu1': 0.3, 'mu2': 0.1}, '滑块木板共速、滑离与相对位移生热交互模拟', '调节滑块与木板质量、初速度及动摩擦因数，观察共速前后 v-t 图像阴影面积差与摩擦生热 Q=fΔx相对。'),
    'PHY-SYN-0002': (1, 'conveyor-belt', 'horizontal', {'vBelt': 5, 'vBlock': 1, 'mu': 0.25, 'len': 8}, '传送带三条位移线段与电机附加功账本模拟', '调节带速、物块初速与带长，对照物块位移、传送带位移与相对划痕三条线段及电动机多消耗的能量。'),
    'PHY-SYN-0004': (1, 'vertical-circle-orbit', 'rope', {'mode': 0, 'vBottom': 7.2, 'r': 1.0}, '竖直圆周最高点临界与未达顶提前脱轨模拟', '调节最低点速度 vBottom 对比 √(5gR) 临界，观察速度不足时小球在过圆心水平线后提前脱离圆弧轨道的轨迹。'),
    'PHY-SYN-0005': (2, 'emi-rod', 'dual', {'double': 1, 'B': 1.0, 'L': 1.0, 'R1': 2.0, 'R2': 4.0, 'v0': 9.0}, '双导体棒感应共速动量守恒与按电阻分热模拟', '调节双棒电阻 R₁、R₂ 与初速度 v₀，观察双棒最终达到共同稳定速度的过程及总焦耳热严格按电阻正比分配。'),
    'PHY-SYN-0006': (1, 'electric-field-capacitor', 'capacitor', {'connected': 0, 'd': 2, 'area': 1, 'er': 1}, '电容器带电液滴平衡：恒压与恒电荷分支对比模拟', '切换断电（恒 Q）与接电（恒 U）并改变板距 d 或正对面积 S，观察板间场强 E 与油滴平衡状态的变化。'),
    'PHY-SYN-0007': (1, 'magnetic-circle', 'bounded', {'mode': 'scaling', 'v': 6, 'B': 1.0, 'width': 8}, '有界磁场偏转圆心角、直径与飞行时间交互模拟', '调节磁场宽度、磁感应强度与速率，读取粒子偏转圆心角 θ 与飞行时间 t=(θ/2π)T 之间的几何对应。'),
    'PHY-SYN-0008': (1, 'force-equilibrium', 'incline', {'theta': 37, 'mu': 0.5, 'push': 25}, '斜面水平推力下静摩擦可行域与双向临界模拟', '调节水平推力 push 与倾角 θ、摩擦因数 μ，观察推力处于过小下滑临界与过大上滑临界之间时的双向静摩擦范围。'),
}

# 112 节静态图课目标小节与资源路径映射（含 BASE 4 课沿用既有图 + 108 课新绘 <KID>.svg）
STATIC_SECTION_MAP = {
    'PHY-BASE-0001': 1, 'PHY-BASE-0002': 1, 'PHY-BASE-0003': 1, 'PHY-BASE-0004': 1,
    'PHY-MECH-0001': 1, 'PHY-MECH-0002': 2, 'PHY-MECH-0004': 1, 'PHY-MECH-0007': 0,
    'PHY-MECH-0008': 0, 'PHY-MECH-0013': 2, 'PHY-MECH-0014': 2, 'PHY-MECH-0015': 1,
    'PHY-MECH-0016': 0, 'PHY-MECH-0017': 1, 'PHY-MECH-0019': 0, 'PHY-MECH-0022': 1,
    'PHY-MECH-0023': 1, 'PHY-MECH-0025': 1, 'PHY-MECH-0028': 1, 'PHY-MECH-0031': 2,
    'PHY-MECH-0033': 2, 'PHY-MECH-0034': 2, 'PHY-MECH-0035': 0, 'PHY-MECH-0036': 0,
    'PHY-MECH-0039': 0, 'PHY-MECH-0040': 1, 'PHY-MECH-0041': 1, 'PHY-MECH-0045': 1,
    'PHY-MECH-0046': 1,
    'PHY-EM-0001': 2, 'PHY-EM-0002': 2, 'PHY-EM-0003': 2, 'PHY-EM-0004': 1,
    'PHY-EM-0007': 1, 'PHY-EM-0008': 1, 'PHY-EM-0009': 2, 'PHY-EM-0012': 0,
    'PHY-EM-0015': 1, 'PHY-EM-0016': 1, 'PHY-EM-0018': 2, 'PHY-EM-0019': 0,
    'PHY-EM-0024': 2, 'PHY-EM-0025': 1, 'PHY-EM-0026': 1, 'PHY-EM-0027': 1,
    'PHY-EM-0028': 2, 'PHY-EM-0029': 1, 'PHY-EM-0032': 0, 'PHY-EM-0033': 1,
    'PHY-EM-0035': 2, 'PHY-EM-0036': 1, 'PHY-EM-0037': 0, 'PHY-EM-0038': 2,
    'PHY-EM-0039': 1, 'PHY-EM-0040': 0, 'PHY-EM-0044': 1, 'PHY-EM-0046': 1,
    'PHY-EM-0047': 1, 'PHY-EM-0049': 0, 'PHY-EM-0050': 1, 'PHY-EM-0051': 1,
    'PHY-THERM-0001': 1, 'PHY-THERM-0003': 1, 'PHY-THERM-0004': 1, 'PHY-THERM-0009': 0,
    'PHY-THERM-0010': 0, 'PHY-THERM-0011': 1, 'PHY-THERM-0012': 1, 'PHY-THERM-0014': 1,
    'PHY-THERM-0016': 1, 'PHY-THERM-0017': 2,
    'PHY-WAVE-0006': 2, 'PHY-WAVE-0010': 2, 'PHY-WAVE-0011': 2, 'PHY-WAVE-0012': 0,
    'PHY-WAVE-0013': 1, 'PHY-WAVE-0014': 1, 'PHY-WAVE-0015': 1,
    'PHY-OPT-0001': 1, 'PHY-OPT-0004': 0, 'PHY-OPT-0005': 1, 'PHY-OPT-0006': 1,
    'PHY-OPT-0007': 1, 'PHY-OPT-0008': 0, 'PHY-OPT-0009': 1,
    'PHY-MOD-0001': 0, 'PHY-MOD-0004': 1, 'PHY-MOD-0006': 0, 'PHY-MOD-0009': 2,
    'PHY-MOD-0012': 2, 'PHY-MOD-0013': 2, 'PHY-MOD-0016': 0,
    'PHY-EXP-0001': 0, 'PHY-EXP-0002': 0, 'PHY-EXP-0003': 0, 'PHY-EXP-0004': 0,
    'PHY-EXP-0005': 1, 'PHY-EXP-0007': 0, 'PHY-EXP-0008': 1, 'PHY-EXP-0009': 0,
    'PHY-EXP-0010': 1, 'PHY-EXP-0013': 2, 'PHY-EXP-0014': 0, 'PHY-EXP-0015': 1,
    'PHY-EXP-0018': 1, 'PHY-EXP-0020': 2, 'PHY-EXP-0021': 1, 'PHY-EXP-0022': 1,
    'PHY-EXP-0023': 0, 'PHY-EXP-0024': 0, 'PHY-EXP-0025': 0,
    'PHY-SYN-0003': 0,
}

# 25 节纯文字/推导不强配图课程
NONE_KIDS = frozenset((
    'PHY-BASE-0005',
    'PHY-MECH-0012', 'PHY-MECH-0032', 'PHY-MECH-0037', 'PHY-MECH-0042',
    'PHY-EM-0005', 'PHY-EM-0006', 'PHY-EM-0013', 'PHY-EM-0017',
    'PHY-EM-0021', 'PHY-EM-0041', 'PHY-EM-0048', 'PHY-EM-0052',
    'PHY-THERM-0002', 'PHY-THERM-0005', 'PHY-THERM-0006', 'PHY-THERM-0007',
    'PHY-THERM-0013', 'PHY-THERM-0015', 'PHY-THERM-0018',
    'PHY-OPT-0010',
    'PHY-MOD-0005', 'PHY-MOD-0010', 'PHY-MOD-0014', 'PHY-MOD-0015',
))


def sanitize_text_for_checks(text):
    """清理 docs/23 禁用词和残留 Markdown，确保可用于安全预览与图注。"""
    s = str(text or '').strip()
    for bad, good in WORD_REPLACEMENT_HINTS.items():
        s = s.replace(bad, good)
    for bad in FORBIDDEN_WORDS:
        if bad in s:
            s = s.replace(bad, '关键点')
    s = re.sub(r'\s+', ' ', s)
    return s


def pick_interactive_model(card):
    """按 196 课全量重构方案返回动态交互模型配置；非动态课返回 None。"""
    kid = card['id']
    spec = DYNAMIC_MODEL_ASSIGNMENTS.get(kid)
    if not spec:
        return None
    _target_sec, model_id, variant, params, title, _guide = spec
    return {
        'kind': 'physics-model',
        'model': model_id,
        'variant': variant,
        'title': title,
        'params': dict(params),
    }


def parse_tiaotiao_concepts(tiaotiao_dir):
    concepts = {}
    concept_dir = tiaotiao_dir / 'references' / 'concepts'
    if not concept_dir.is_dir():
        return concepts

    for path in sorted(concept_dir.glob('*.md')):
        slug = path.stem
        text = path.read_text(encoding='utf-8')
        fm = {}
        body = text
        if text.startswith('---\n'):
            end_idx = text.find('\n---\n', 4)
            if end_idx != -1:
                fm_text = text[4:end_idx]
                body = text[end_idx + 5:]
                for line in fm_text.splitlines():
                    if ':' not in line:
                        continue
                    k, v = line.split(':', 1)
                    k = k.strip()
                    v = v.strip()
                    if v.startswith('[') and v.endswith(']'):
                        inner = v[1:-1].strip()
                        fm[k] = [x.strip() for x in inner.split(',') if x.strip()] if inner else []
                    else:
                        fm[k] = v

        # 提取第一段核心说明（# 标题后第一段）
        paras = [p.strip() for p in re.split(r'\n\n+', body) if p.strip() and not p.strip().startswith('#') and not p.strip().startswith('![')]
        summary = paras[0] if paras else ''
        summary = re.sub(r'〔卡[^〕]+〕', '', summary).strip()
        if len(summary) > 180:
            summary = summary[:177] + '...'

        subheadings = re.findall(r'^###\s+(.+)$', body, re.M)[:6]
        img_captions = re.findall(r'!\[([^\]]{4,160})\]\(', body)[:5]

        concepts[slug] = {
            'slug': slug,
            'title': fm.get('concept', slug),
            'aliases': fm.get('aliases', []),
            'modules': fm.get('modules', []),
            'lectures': fm.get('lectures', []),
            'summary': summary,
            'subheadings': [re.sub(r'（[^）]+）', '', h).strip() for h in subheadings],
            'img_captions': img_captions,
            'search_text': ' '.join([fm.get('concept', '')] + fm.get('aliases', []) + subheadings),
        }
    return concepts


def parse_tiaotiao_lessons(tiaotiao_dir):
    lessons = {}
    lesson_dir = tiaotiao_dir / 'references' / 'lessons'
    if not lesson_dir.is_dir():
        return lessons

    # 同时读 INDEX.md 提取别名
    index_aliases = {}
    index_path = tiaotiao_dir / 'references' / 'INDEX.md'
    if index_path.is_file():
        for line in index_path.read_text(encoding='utf-8').splitlines():
            m = re.match(r'^-\s+lessons/([^.\s]+)\.md\s+([^\t\n]+)$', line.strip())
            if m:
                index_aliases[m.group(1)] = m.group(2).strip()

    for path in sorted(lesson_dir.glob('*.md')):
        lid = path.stem
        book = lid.split('-')[0]
        text = path.read_text(encoding='utf-8')
        title = ''
        for line in text.splitlines()[:15]:
            if line.startswith('# '):
                title = line[2:].strip()
                break

        # 提取知识卡片（### id 〔类型〕 标题）
        cards = []
        matches = list(re.finditer(r'^###\s+(\S+)\s+〔([^〕]+)〕\s*(.*)$', text, re.M))
        for idx, m in enumerate(matches):
            cid = m.group(1).strip()
            ctype = m.group(2).strip()
            ctitle = m.group(3).strip()
            start = m.end()
            end = matches[idx + 1].start() if idx + 1 < len(matches) else len(text)
            chunk = text[start:end].strip()
            # 取前 220 字纯净摘要
            clean_chunk = re.sub(r'!\[([^\]]*)\]\([^)]+\)', r'[图:\1]', chunk)
            clean_chunk = re.sub(r'\s+', ' ', clean_chunk).strip()
            if len(clean_chunk) > 220:
                clean_chunk = clean_chunk[:217] + '...'
            cards.append({
                'id': cid,
                'type': ctype,
                'title': ctitle,
                'excerpt': clean_chunk,
            })

        img_captions = re.findall(r'!\[([^\]]{4,160})\]\(', text)[:6]
        lessons[lid] = {
            'lesson_id': lid,
            'book': book,
            'title': title or index_aliases.get(lid, lid),
            'card_count': len(cards),
            'cards': cards,
            'img_captions': img_captions,
            'search_text': ' '.join([title, index_aliases.get(lid, '')] + [c['title'] for c in cards]),
        }
    return lessons


def _char_bigrams(s):
    s = re.sub(r'[^\u4e00-\u9fffA-Za-z0-9]', '', s or '').lower()
    grams = set()
    for i in range(len(s) - 1):
        grams.add(s[i:i + 2])
    for ch in re.findall(r'[\u4e00-\u9fff]', s):
        grams.add(ch)
    return grams


def score_match(card, item_text, item_books, mod_weights):
    title = card.get('nameCn', '')
    topic = card.get('topic', '')
    what = card.get('what', '')
    rules = ' '.join(card.get('rules') or [])
    target_title_grams = _char_bigrams(title)
    target_topic_grams = _char_bigrams(topic + ' ' + what[:120] + ' ' + rules[:120])
    cand_grams = _char_bigrams(item_text)
    if not cand_grams:
        return 0.0
    title_overlap = len(target_title_grams & cand_grams) / max(1, len(target_title_grams))
    topic_overlap = len(target_topic_grams & cand_grams) / max(1, len(target_topic_grams))
    book_boost = max([mod_weights.get(b, 0.3) for b in item_books] or [0.3])
    return round((title_overlap * 5.0 + topic_overlap * 2.5) * book_boost, 4)


def build_mapping(tiaotiao_dir=DEFAULT_TIAOTIAO_DIR, output_path=DEFAULT_MAP_PATH):
    if not PHYSICS_KB_PATH.is_file():
        raise FileNotFoundError(f'找不到物理知识库: {PHYSICS_KB_PATH}')
    cards = json.loads(PHYSICS_KB_PATH.read_text(encoding='utf-8'))
    rewritten_set = {p.stem for p in LESSONS_PHYSICS_DIR.glob('*.json')}

    if not tiaotiao_dir:
        raise FileNotFoundError('未指定外部物理参考库目录：请设置环境变量 GAOKAO_PHYSICS_SKILL_DIR 或传入 --source-dir')
    concepts = parse_tiaotiao_concepts(tiaotiao_dir)
    lessons = parse_tiaotiao_lessons(tiaotiao_dir)
    if not concepts or not lessons:
        raise FileNotFoundError(f'无法读取外部物理参考知识库: {tiaotiao_dir}')

    entries = {}
    for card in cards:
        kid = card['id']
        mod = card.get('module', '')
        name = card.get('nameCn', '')
        mod_weights = MODULE_BOOK_WEIGHTS.get(mod, {'bixiu1': 1.0})

        # 1. 组合精选 + 自动评分概念
        curated_slugs = [s for s in CURATED_CONCEPTS.get(kid, []) if s in concepts]
        scored_concepts = []
        for slug, cinfo in concepts.items():
            s = score_match(card, cinfo['search_text'], cinfo['modules'], mod_weights)
            if slug in curated_slugs:
                s += 20.0 - curated_slugs.index(slug) * 1.5
            scored_concepts.append((s, slug, cinfo))
        scored_concepts.sort(key=lambda x: (-x[0], x[1]))

        top_concepts = []
        for sc, slug, cinfo in scored_concepts[:5]:
            if sc <= 0 and slug not in curated_slugs:
                continue
            top_concepts.append({
                'slug': slug,
                'title': cinfo['title'],
                'score': round(sc, 2),
                'modules': cinfo['modules'],
                'lectures': cinfo['lectures'][:6],
                'summary': sanitize_text_for_checks(cinfo['summary']),
            })
            if len(top_concepts) >= 4:
                break

        # 2. 从概念关联的 lectures + 课程直接文本评分提取匹配讲次
        linked_lectures = {}
        for idx_c, tc in enumerate(top_concepts):
            for l_id in concepts[tc['slug']]['lectures']:
                linked_lectures[l_id] = max(linked_lectures.get(l_id, 0.0), 8.0 - idx_c * 1.5)

        scored_lessons = []
        for lid, linfo in lessons.items():
            s = score_match(card, linfo['search_text'], [linfo['book']], mod_weights)
            s += linked_lectures.get(lid, 0.0)
            scored_lessons.append((s, lid, linfo))
        scored_lessons.sort(key=lambda x: (-x[0], x[1]))

        top_lessons = []
        for sc, lid, linfo in scored_lessons[:4]:
            # 挑选最代表性的卡片（优先 概念/方法/结论/易错/例题 各 1–2 张，总上限 8 张）
            picked_cards = []
            by_type = Counter()
            for kc in linfo['cards']:
                if by_type[kc['type']] >= 2:
                    continue
                picked_cards.append({
                    'id': kc['id'],
                    'type': kc['type'],
                    'title': sanitize_text_for_checks(kc['title']),
                    'excerpt': sanitize_text_for_checks(kc['excerpt']),
                })
                by_type[kc['type']] += 1
                if len(picked_cards) >= 8:
                    break
            top_lessons.append({
                'lesson_id': lid,
                'book': linfo['book'],
                'title': linfo['title'],
                'score': round(sc, 2),
                'cards_preview': picked_cards,
                'img_captions': [sanitize_text_for_checks(ic) for ic in linfo['img_captions'][:3]],
            })

        # 3. 按 196 课全量方案绑定配图 / 动态交互模型 / 无图，生成合规推荐图注
        dyn_spec = DYNAMIC_MODEL_ASSIGNMENTS.get(kid)
        if dyn_spec is not None:
            visual_mode = 'interactive'
            target_section = dyn_spec[0]
            svg_rel = None
            model_coords = pick_interactive_model(card)
            fig_title = sanitize_text_for_checks(dyn_spec[4])
            fig_caption = sanitize_text_for_checks(dyn_spec[5]).replace('$', '')
            rec_fig = {
                'coords': model_coords,
                'title': fig_title,
                'caption': fig_caption,
            }
        elif kid in STATIC_SECTION_MAP:
            visual_mode = 'static'
            target_section = STATIC_SECTION_MAP[kid]
            if kid in ('PHY-BASE-0001', 'PHY-BASE-0002', 'PHY-BASE-0003', 'PHY-BASE-0004'):
                svg_rel = f'assets/diagrams/physics-foundations-{kid}.svg'
            else:
                svg_rel = f'assets/figures/physics/{kid}.svg'
            model_coords = None
            fig_title = sanitize_text_for_checks(f'{name}核心原理图解')
            core_hint = sanitize_text_for_checks(card.get('what', '') or f'{name}的关键物理量、状态或电路几何关系')
            if len(core_hint) > 80:
                core_hint = core_hint[:78] + '。'
            fig_caption = sanitize_text_for_checks(f'{name}原理示意图：{core_hint}').replace('$', '')
            rec_fig = {
                'asset': svg_rel,
                'title': fig_title,
                'caption': fig_caption,
            }
        elif kid in NONE_KIDS:
            visual_mode = 'none'
            target_section = None
            svg_rel = None
            model_coords = None
            rec_fig = None
        else:
            raise ValueError(f'{kid} 未在 196 课全量方案中登记')

        entries[kid] = {
            'knowledge_id': kid,
            'module': mod,
            'topic': card.get('topic', ''),
            'name': name,
            'rewritten': kid in rewritten_set,
            'visual_mode': visual_mode,
            'target_section': target_section,
            'concepts': top_concepts,
            'lessons': top_lessons,
            'figure_asset': svg_rel,
            'interactive_model': model_coords,
            'recommended_figure': rec_fig,
        }

    payload = {
        'schema_version': '2.0',
        'source_kb': str(PHYSICS_KB_PATH.relative_to(ROOT)).replace('\\', '/'),
        'external_skill_source': f'external-physics-ref (concepts={len(concepts)}, lessons={len(lessons)})',
        'total_physics_lessons': len(entries),
        'rewritten_count': sum(1 for v in entries.values() if v['rewritten']),
        'pending_count': sum(1 for v in entries.values() if not v['rewritten']),
        'interactive_count': sum(1 for v in entries.values() if v['visual_mode'] == 'interactive'),
        'static_count': sum(1 for v in entries.values() if v['visual_mode'] == 'static'),
        'none_count': sum(1 for v in entries.values() if v['visual_mode'] == 'none'),
        'interactive_models_catalog': INTERACTIVE_MODEL_SPECS,
        'entries': entries,
    }
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    return payload


def verify_mapping(map_path=DEFAULT_MAP_PATH):
    if not map_path.is_file():
        print(f'[FAIL] 映射文件不存在: {map_path}')
        return 1
    payload = json.loads(map_path.read_text(encoding='utf-8'))
    cards = json.loads(PHYSICS_KB_PATH.read_text(encoding='utf-8'))
    kb_ids = [c['id'] for c in cards]
    entries = payload.get('entries', {})

    errors = []
    if set(kb_ids) != set(entries.keys()):
        missing = sorted(set(kb_ids) - set(entries.keys()))
        extra = sorted(set(entries.keys()) - set(kb_ids))
        errors.append(f'知识点 ID 集合不一致: missing={missing[:5]}, extra={extra[:5]}')

    model_counts = Counter()
    mode_counts = Counter()
    for kid in kb_ids:
        item = entries.get(kid, {})
        if not item.get('concepts'):
            errors.append(f'{kid}: concepts 为空')
        if not item.get('lessons'):
            errors.append(f'{kid}: lessons 为空')
        vmode = item.get('visual_mode')
        mode_counts[vmode] += 1
        im = item.get('interactive_model')
        rf = item.get('recommended_figure')
        fa = item.get('figure_asset')
        if vmode == 'interactive':
            if not isinstance(im, dict) or im.get('model') not in INTERACTIVE_MODEL_SPECS:
                errors.append(f'{kid}: 未知或缺失交互模型 {im!r}')
            else:
                model_counts[im['model']] += 1
            if fa is not None:
                errors.append(f'{kid}: 动态模型课 figure_asset 应为 None')
            if not isinstance(rf, dict) or 'coords' not in rf or 'asset' in rf:
                errors.append(f'{kid}: 动态模型课 recommended_figure 只能包含 coords，不能挂 asset')
        elif vmode == 'static':
            if im is not None:
                errors.append(f'{kid}: 静态图课 interactive_model 应为 None')
            if not fa or fa.endswith('-fig1.svg'):
                errors.append(f'{kid}: 静态图路径异常 {fa!r}')
            if not isinstance(rf, dict) or 'asset' not in rf or 'coords' in rf:
                errors.append(f'{kid}: 静态图课 recommended_figure 只能包含 asset，不能挂 coords')
        elif vmode == 'none':
            if im is not None or fa is not None or rf is not None:
                errors.append(f'{kid}: 无图课不应包含 figure_asset/interactive_model/recommended_figure')
        else:
            errors.append(f'{kid}: 非法 visual_mode={vmode!r}')

        if isinstance(rf, dict):
            for txt_field in ('title', 'caption'):
                val = rf.get(txt_field, '')
                if not val.strip():
                    errors.append(f'{kid}: recommended_figure.{txt_field} 为空')
                if '静态原理图展示了' in val or '下方动态交互模型' in val:
                    errors.append(f'{kid}: recommended_figure.{txt_field} 残留假图注话术')
                for bad in FORBIDDEN_WORDS:
                    if bad in val:
                        errors.append(f'{kid}: recommended_figure.{txt_field} 含禁用词 {bad!r}')

    if mode_counts['interactive'] != 59 or mode_counts['static'] != 112 or mode_counts['none'] != 25:
        errors.append(f'三类处置总数不符合 59/112/25: {dict(mode_counts)}')

    if errors:
        print(f'[FAIL] 物理映射校验发现 {len(errors)} 处问题:')
        for e in errors[:20]:
            print('  -', e)
        return 1

    print(f'[PASS] 物理全量映射校验通过: {len(entries)}/{len(kb_ids)} 课 100% 覆盖')
    print(f'       动态 {mode_counts["interactive"]} 课 | 静态 {mode_counts["static"]} 课 | 无图 {mode_counts["none"]} 课')
    print(f'       已改写 {payload["rewritten_count"]} 课 | 待改写 {payload["pending_count"]} 课')
    print('       21 大交互模型分布:', dict(sorted(model_counts.items())))
    return 0


def query_mapping(kid, map_path=DEFAULT_MAP_PATH):
    if not map_path.is_file():
        print(f'请先运行 --build 生成 {map_path}')
        return 1
    payload = json.loads(map_path.read_text(encoding='utf-8'))
    item = payload.get('entries', {}).get(kid)
    if not item:
        print(f'未找到知识点: {kid}')
        return 1
    print(f'=== {item["knowledge_id"]} · {item["name"]} ({item["module"]} / {item["topic"]}) ===')
    print(f'状态: {"已改写" if item["rewritten"] else "待改写"} | 配图模式: {item.get("visual_mode")} | 目标小节: S{item.get("target_section")}')
    print(f'静态 SVG: {item.get("figure_asset")}')
    im = item.get('interactive_model')
    if im:
        print(f'交互模型: {im["model"]} (variant={im.get("variant")}, params={im.get("params")})')
    else:
        print('交互模型: 无')
    print('\n[匹配概念条]')
    for c in item['concepts']:
        print(f'  - concepts/{c["slug"]}.md 《{c["title"]}》(score={c["score"]})')
        print(f'    {c["summary"]}')
    print('\n[匹配同步讲义]')
    for l in item['lessons']:
        print(f'  - lessons/{l["lesson_id"]}.md 《{l["title"]}》(score={l["score"]})')
        for kc in l['cards_preview'][:4]:
            print(f'      * [{kc["type"]}] {kc["title"]}: {kc["excerpt"][:90]}...')
    return 0


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser(description='高考物理 196 课 ↔ 外部物理参考知识库映射工具')
    ap.add_argument('--build', action='store_true', help='构建 content/physics_tiaotiao_map.json')
    ap.add_argument('--source-dir', default='', help='外部物理参考库目录（默认读取 GAOKAO_PHYSICS_SKILL_DIR）')
    ap.add_argument('--verify', action='store_true', help='校验映射完整性与无禁用词')
    ap.add_argument('--query', help='查询指定 PHY-* 知识点的映射与素材摘要')
    args = ap.parse_args()

    if args.build:
        src_dir = Path(args.source_dir) if args.source_dir else DEFAULT_TIAOTIAO_DIR
        payload = build_mapping(tiaotiao_dir=src_dir)
        print(f'已生成 {DEFAULT_MAP_PATH.relative_to(ROOT)}（{payload["total_physics_lessons"]} 课）')
        return verify_mapping()
    if args.verify:
        return verify_mapping()
    if args.query:
        return query_mapping(args.query)
    ap.print_help()
    return 0


if __name__ == '__main__':
    sys.exit(main())
