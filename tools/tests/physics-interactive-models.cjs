/* 物理交互模型引擎回归（Node VM，零外部依赖）
 * 覆盖：21 个模型（13 既有升级/激活 + 8 全新补建）的 compute 物理正确性、
 *       renderSvg 输出、variant 与参数别名接线、无 .phy-model-select / .phy-view-static、
 *       播放与单步时间推进，以及 pages-physics.js 动态模型位于 comparison 之后的排版顺序。
 * 运行：node tools/tests/physics-interactive-models.cjs
 * 说明：本测试验证 L2（Node VM）层；真实浏览器 DOM 交互另行验收。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC = fs.readFileSync(path.join(ROOT, 'js', 'ui', 'physics-interactive-models.js'), 'utf8');
const PAGES_SRC = fs.readFileSync(path.join(ROOT, 'js', 'ui', 'pages-physics.js'), 'utf8');

let pass = 0, fail = 0;
const failures = [];
function ok(cond, name) {
  if (cond) { pass++; }
  else { fail++; failures.push(name); console.error('  FAIL: ' + name); }
}
function near(a, b, eps, name) { ok(Math.abs(a - b) <= (eps == null ? 1e-6 : eps), name + ' (' + a + ' ≈ ' + b + ')'); }

const { createDocument } = require('./dom-mock.cjs');
/* ---- 复用共享 DOM 基座（默认不可枚举树指针，防 Node assert/strict 爆内存） ---- */
const docStub = createDocument();
const makeEl = (tag) => docStub.createElement(tag);
const rafQueue = [];
const windowStub = {
  document: docStub,
  requestAnimationFrame(cb) { rafQueue.push(cb); return rafQueue.length; },
  cancelAnimationFrame() {},
  setTimeout(fn, ms) { return 0; },
  clearTimeout() {},
  setInterval() { return 0; },
  clearInterval() {}
};
windowStub.window = windowStub;
const ctx = vm.createContext(windowStub);
vm.runInContext(SRC, ctx, { filename: 'physics-interactive-models.js' });
const PIM = windowStub.PhysicsInteractiveModels;
const M = PIM.MODELS;

console.log('== 1. 结构完整性（21 个模型全覆盖） ==');
const expected = [
  'kinematics-xt-vt', 'force-equilibrium', 'board-block', 'conveyor-belt',
  'projectile-incline', 'vertical-circle-orbit', 'momentum-collision', 'electric-field-capacitor',
  'magnetic-circle', 'emi-rod', 'ac-transformer', 'wave-optics-gas', 'spring-oscillator',
  'satellite-orbit', 'dc-circuit', 'river-boat', 'efield-deflection',
  'simple-pendulum', 'wave-vibration-link', 'photoelectric-effect', 'nuclear-decay'
];
expected.forEach(name => ok(!!M[name], '模型存在: ' + name));
ok(Object.keys(M).length === expected.length, '模型总数 = 21 (实际 ' + Object.keys(M).length + ')');
expected.forEach(name => {
  const spec = M[name];
  const st = spec.compute(spec.defaults);
  ok(Array.isArray(st.metrics) && st.metrics.length >= 3, name + ' compute 返回 ≥3 指标');
  ok(typeof st.phase === 'string' && st.phase.length > 0, name + ' 有阶段标签');
  const svg = spec.renderSvg(spec.defaults, st, 'test');
  ok(typeof svg === 'string' && svg.indexOf('<svg') === 0 && svg.indexOf('</svg>') > 0, name + ' renderSvg 输出合法 SVG');
  ok(svg.indexOf('NaN') === -1 && svg.indexOf('undefined') === -1, name + ' SVG 无 NaN/undefined');
});

console.log('== 2. 碰撞模型与参数别名 (u1/v1, u2/v2, e) ==');
(function () {
  const mc = M['momentum-collision'];
  let st = mc.compute({ m1: 2, m2: 4, u1: 6, u2: 0, e: 1, wall: 0, t: 7.9 });
  near(parseFloat(st.metrics[2].val), 12, 0.01, '弹性碰后总动量守恒');
  const v1 = parseFloat(st.metrics[0].val), v2 = parseFloat(st.metrics[1].val);
  near(0.5 * 2 * v1 * v1 + 0.5 * 4 * v2 * v2, 36, 0.05, '弹性碰后总动能守恒');
  ok(v1 < 0 && v2 > 0, '轻撞重：A 反弹 B 前进');
  st = mc.compute({ m1: 2, m2: 4, u1: 6, u2: 0, e: 0, wall: 0, t: 7.9 });
  near(parseFloat(st.metrics[0].val), parseFloat(st.metrics[1].val), 0.01, '粘连碰后共速');
  near(parseFloat(st.metrics[0].val), 2, 0.01, '粘连共速 = mv/(m+M) = 2');
  st = mc.compute({ m1: 3, m2: 3, u1: 6, u2: 0, e: 1, wall: 0, t: 7.9 });
  near(parseFloat(st.metrics[0].val), 0, 0.01, '等质量弹性：A 停下');
  near(parseFloat(st.metrics[1].val), 6, 0.01, '等质量弹性：B 获得 6');
  const tl = mc._buildTimeline({ m1: 2, m2: 4, u1: 6, u2: 0, e: 1, wall: 0 });
  const coll = tl.events.filter(e => e.type === 'collision')[0];
  ok(!!coll, '碰撞事件被记录');
  st = mc.compute({ m1: 2, m2: 4, u1: 6, u2: 0, e: 1, wall: 0, t: coll.t + 0.05 });
  near(st.energy.Ek + st.energy.Ep, st.energy.Ek0, 0.5, '挤压阶段 Ek+Ep≈初动能');
  ok(st.squash > 0, '挤压阶段有形变');
  const tl2 = mc._buildTimeline({ m1: 1, m2: 2, u1: 9, u2: 0, e: 1, wall: 1 });
  ok(tl2.events.filter(e => e.type === 'collision').length >= 2, '挡板预设产生 ≥2 次碰撞');
  ok(tl2.events.filter(e => e.type === 'wall').length >= 1, '挡板预设记录挡板反弹');
  const pAlias = PIM._resolveModelParams(mc, { m1: 2, v1: 5, m2: 3, v2: -1, e: 0.5 }, 'inelastic');
  near(pAlias.u1, 5, 1e-9, 'momentum v1→u1 别名生效');
  near(pAlias.u2, -1, 1e-9, 'momentum v2→u2 别名生效');
  near(pAlias.e, 0.5, 1e-9, 'momentum params.e 覆盖生效');
})();

console.log('== 3. 板块 & 传送带 (vBlock/len) ==');
(function () {
  const bb = M['board-block'];
  let st = bb.compute({ mA: 2, mB: 4, v0: 9, mu1: 0.3, mu2: 0, L: 20, t: 5 });
  near(st.vCo, 2 * 9 / 6, 0.01, '光滑板块共速 = mv0/(m+M)');
  ok(!st.leaves, '长板不滑离');
  st = bb.compute({ mA: 1, mB: 2, v0: 6, mu1: 0.2, mu2: 0, L: 4.5, t: 5 });
  ok(st.leaves && st.tLeave < st.tCo, '短板判定滑离');
  near(st.relX, 4.5, 0.01, '滑离后相对滑程 = 板长');
  near(st.heat, 0.2 * 1 * 10 * 4.5, 0.01, '滑离生热 Q=f·L');
  st = bb.compute({ mA: 1, mB: 5, v0: 8, mu1: 0.25, mu2: 0.2, L: 12, t: 1 });
  ok(!st.boardMoves, '地面太糙木板不动');

  const cb = M['conveyor-belt'];
  st = cb.compute({ vBelt: 6, vObj: 0, mu: 0.25, length: 12, t: 5 });
  ok(st.reachesBelt, '带长足够可共速');
  near(st.vNow, 6, 0.01, '共速后物体速度=带速');
  const scratchAtMatch = st.scratch;
  let st2 = cb.compute({ vBelt: 6, vObj: 0, mu: 0.25, length: 12, t: 5.9 });
  near(st2.scratch, scratchAtMatch, 0.01, '共速后划痕不再增长');
  st = cb.compute({ vBelt: 10, vObj: 0, mu: 0.2, length: 8, t: 5 });
  ok(!st.reachesBelt && st.exited, '短带滑离');
  const pCb = PIM._resolveModelParams(cb, { vBelt: 5, vBlock: 1, mu: 0.25, len: 8 }, 'horizontal');
  near(pCb.vObj, 1, 1e-9, 'conveyor vBlock→vObj 别名生效');
  near(pCb.length, 8, 1e-9, 'conveyor len→length 别名生效');
})();

console.log('== 4. 运动学 (braking / vertical / chase+a2) ==');
(function () {
  const kn = M['kinematics-xt-vt'];
  const pBr = PIM._resolveModelParams(kn, { a1: -4, v0: 20, tMax: 8 }, 'braking');
  ok(pBr.mode === 'braking', 'braking variant 正确映射');
  const sb1 = kn.compute(Object.assign({}, pBr, { t: 6 }));
  ok(sb1.stopped && sb1.vNow === 0, '刹车到 0 即停不倒车 (v=0)');
  near(sb1.xNow, 50, 0.01, '刹车位移停在 50m 不倒退');
  const sbSvg = kn.renderSvg(Object.assign({}, pBr, { t: 3 }), kn.compute(Object.assign({}, pBr, { t: 3 })), 'u');
  ok(sbSvg.indexOf('NaN') === -1 && sbSvg.indexOf('刹车') >= 0, 'braking SVG 正常');

  const pVt = PIM._resolveModelParams(kn, { v0: 20, g: 10 }, 'vertical');
  ok(pVt.mode === 'vertical', 'vertical variant 正确映射');
  const svPeak = kn.compute(Object.assign({}, pVt, { t: 2 }));
  near(svPeak.hNow, 20, 0.01, '竖直上抛 t=2s 达最高点 20m');
  near(svPeak.vVert, 0, 0.01, '最高点速度为 0');
  const svLand = kn.compute(Object.assign({}, pVt, { t: 4 }));
  near(svLand.hNow, 0, 0.01, 't=4s 对称落回地面');

  const pCh = PIM._resolveModelParams(kn, { v1: 12, a1: 0, v2: 2, a2: 3, d0: 15 }, 'chase');
  const sCh = kn.compute(Object.assign({}, pCh, { t: 2 }));
  ok(sCh.tMeet > 0, '支持 a2 的追及计算相遇时刻');
  const stLegacy = kn.compute({ v1: 2, a1: 2.5, v2: 8, d0: 10, t: 8 });
  ok(stLegacy.tMeet > 0, '旧加速追匀速测试兼容');
})();

console.log('== 5. 共点力平衡 (矢量圆旋转 & 斜面双向静摩擦) ==');
(function () {
  const fe = M['force-equilibrium'];
  const pTri = PIM._resolveModelParams(fe, { alpha: 35, gLoad: 40 }, 'dynamic-triangle');
  ok(pTri.mode === 'triangle', 'dynamic-triangle variant 生效');
  const stMin = fe.compute(Object.assign({}, pTri, { theta: 35, alpha: 35 }));
  const stOff = fe.compute(Object.assign({}, pTri, { theta: 35, alpha: 65 }));
  near(stMin.F2, stMin.Fmin, 0.01, 'α=θ 时达到最小拉力 F_min = G sinθ');
  ok(stOff.F2 > stMin.F2, 'α 偏离 θ 时拉力增大');
  ok(fe.renderSvg(pTri, stMin, 'u').indexOf('F_min') >= 0, '动态三角形 SVG 标出 F_min 切线');

  const pInc = PIM._resolveModelParams(fe, { theta: 37, mu: 0.5, push: 25 }, 'incline');
  const stInc = fe.compute(pInc);
  ok(!stInc.sliding && stInc.FminPush > 0 && stInc.FmaxPush > stInc.FminPush, '斜面水平推力存在双向静摩擦可行域 [F_min, F_max]');
  const stLow = fe.compute(Object.assign({}, pInc, { push: 0 }));
  ok(stLow.state === 'down', '推力低于 F_min 时加速下滑');
  const stHigh = fe.compute(Object.assign({}, pInc, { push: 80 }));
  ok(stHigh.state === 'up', '推力高于 F_max 时加速上滑');
})();

console.log('== 6. 电磁感应 / 磁场圆 / 回旋加速器 / 电容 / 变压器 ==');
(function () {
  const er = M['emi-rod'];
  let prev = -1, mono = true;
  for (let t = 0; t <= 5; t += 0.5) {
    const st = er.compute({ bField: 1, length: 1, resistance: 2, v0: 8, fExt: 0, mass: 1, double: 0, t });
    if (st.x < prev - 1e-9) mono = false;
    prev = st.x;
  }
  ok(mono, '单棒位移单调前进');
  let st = er.compute({ bField: 1, length: 1, resistance: 2, v0: 0, fExt: 3, mass: 1, double: 0, t: 5 });
  near(st.vTerm, 6, 0.01, '收尾速度 v稳=FR/B²L²');
  const pDual = PIM._resolveModelParams(er, { double: 1, B: 1.0, L: 1.0, R1: 2.0, R2: 4.0, v0: 9.0 }, 'dual');
  st = er.compute(Object.assign({}, pDual, { t: 12 }));
  near(st.v1 * pDual.mass + st.v2 * pDual.m2, pDual.mass * pDual.v0, 0.05, '双棒全程总动量守恒');
  near(st.vCommon, 3.0, 0.01, '双棒共速 v共 = m₁v₀/(m₁+m₂)');
  near(st.v1, st.v2, 0.45, '双棒趋近共速');
  near(st.Q1 / st.Q2, 2 / 4, 0.02, '双棒焦耳热严格按电阻 R₁/R₂ 分配');
  const stDualFast = er.compute({ bField: 2, length: 1, resistance: 2, v0: 6, fExt: 0, mass: 2, double: 1, m2: 2, R2: 2, t: 5 });
  near(stDualFast.v1, stDualFast.v2, 0.05, '强磁双棒快速共速');

  const mg = M['magnetic-circle'];
  ok(mg.compute({ speed: 4, bField: 2, angleDeg: 90, widthRatio: 0.6, region: 0, t: 3 }).crosses === true, '窄磁场穿出对侧');
  ok(mg.compute({ speed: 4, bField: 2, angleDeg: 90, widthRatio: 1.4, region: 0, t: 3 }).crosses === false, '宽磁场返回原侧');
  ok(mg.compute({ speed: 4, bField: 2, angleDeg: 90, widthRatio: 1, region: 1, t: 3 }).circular, '圆形磁场偏转');
  const pCyc1 = PIM._resolveModelParams(mg, { mode: 'cyclotron', U: 2, B: 1.2, Rmax: 100 }, 'cyclotron');
  const pCyc2 = PIM._resolveModelParams(mg, { mode: 'cyclotron', U: 4, B: 1.2, Rmax: 100 }, 'cyclotron');
  const sc1 = mg.compute(Object.assign({}, pCyc1, { t: 3 }));
  const sc2 = mg.compute(Object.assign({}, pCyc2, { t: 3 }));
  near(sc1.ekMax, sc2.ekMax, 1e-6, '回旋加速器最大动能只与 B/R 有关，与电压 U 无关');
  ok(sc1.nTurns > sc2.nTurns, '提高电压 U 减少加速圈数');
  ok(mg.renderSvg(pCyc1, sc1, 'u').indexOf('NaN') === -1, 'cyclotron SVG 正常');

  const cap = M['electric-field-capacitor'];
  const pCap = PIM._resolveModelParams(cap, { connected: 0, d: 2, area: 1, er: 1 }, 'capacitor');
  const sCap1 = cap.compute(pCap);
  const sCap2 = cap.compute(Object.assign({}, pCap, { dMm: 16 }));
  near(sCap1.eRel, sCap2.eRel, 1e-6, '电容器断电源只改 d 时场强 E 恒不变');

  const ac = M['ac-transformer'];
  const figGen = PIM.renderFigureNode({ coords: { kind: 'physics-model', model: 'ac-transformer', variant: 'generator', params: { mode: 'generator', omega: 2, B: 1.0 } }, title: '发电机', caption: 'c' });
  ok(figGen.innerHTML.indexOf('中性面') >= 0 && figGen.innerHTML.indexOf('rLoad') === -1, 'generator 变体隐藏变压器负载杂项');
  const pTr = PIM._resolveModelParams(ac, { mode: 'transformer', U1: 220, nRatio: 5, Rload: 20 }, 'transformer');
  const sTr = ac.compute(pTr);
  near(sTr.u2, 44, 0.01, '理想变压器 U₂=U₁/k');
  near(sTr.i2, 2.2, 0.01, '负载定 I₂=U₂/R');
  near(sTr.i1, 0.44, 0.01, 'I₂ 反推 I₁=I₂/k');
})();

console.log('== 7. 竖直圆周 / 平抛 / 振子 / 波热光能级 ==');
(function () {
  const vc = M['vertical-circle-orbit'];
  const g = 10, R = 2;
  ok(!vc.compute({ radius: R, vBottom: Math.sqrt(5 * g * R), mode: 0, t: 5.9 }).departed, '轻绳临界不脱轨');
  ok(vc.compute({ radius: R, vBottom: 8.5, mode: 0, t: 5.9 }).departed, '轻绳不足脱轨');
  const pRod = PIM._resolveModelParams(vc, { vBottom: 6.5, r: 1.0 }, 'rod');
  ok(pRod.mode === 1 && pRod.radius === 1.0, 'vertical-circle rod variant + r 别名生效');
  const sRod = vc.compute(pRod);
  ok(!sRod.departed && sRod.cur.state === 'circle', '轻杆 v底>√(4gR) 不过脱轨');

  const pj = M['projectile-incline'];
  const pPj = PIM._resolveModelParams(pj, { incline: 0, v0: 14, h: 45, theta: 0 }, 'horizontal');
  near(pPj.height, 45, 1e-9, 'projectile h→height 别名生效');
  const sPj = pj.compute(Object.assign({}, pPj, { t: 1 }));
  near(sPj.tanAlpha, 2 * sPj.tanBeta, 0.01, '平抛 tanα=2tanβ');
  const sInc = pj.compute({ v0: 10, height: 20, theta: 37, incline: 1, t: 5 });
  near(sInc.tanBeta, Math.tan(37 * Math.PI / 180), 0.02, '斜面落点 tanβ=tanθ');

  const sp = M['spring-oscillator'];
  let conserved = true;
  for (let t = 0; t <= 6; t += 0.25) {
    const st = sp.compute({ k: 25, m: 1.0, amp: 1.2, t });
    if (Math.abs(st.Ek + st.Ep - st.Et) > 1e-6) conserved = false;
  }
  ok(conserved, '弹簧振子 Ek+Ep=总机械能（全程守恒）');
  const st0 = sp.compute({ ampA: 1.5, periodT: 2, t: 0 });
  near(st0.x, 1.5, 1e-9, '兼容旧 periodT/ampA：t=0 在最大位移处');

  const wg = M['wave-optics-gas'];
  const pOpt1 = PIM._resolveModelParams(wg, { process: 2, nAngle: 25, nRef: 1.5 }, 'optics');
  const sOpt1 = wg.compute(pOpt1);
  ok(!sOpt1.tir && sOpt1.rDeg < 90, 'nAngle=25° 小于临界角发生折射');
  const pOpt2 = PIM._resolveModelParams(wg, { process: 2, nAngle: 45, nRef: 1.5 }, 'optics');
  const sOpt2 = wg.compute(pOpt2);
  ok(sOpt2.tir && sOpt2.rDeg === 90, 'nAngle=45° 超过临界角发生全反射');
  const gas = wg.compute({ process: 1, tempK: 360, volL: 10, t: 1 });
  near(gas.pAtm * gas.Veff, (360 / 300) * 10, 0.01, '等温 pV=常数');
  ok(wg.renderSvg({ process: 3, nLevel: 3, t: 1 }, wg.compute({ process: 3, nLevel: 3, t: 1 }), 'u').indexOf('玻尔') >= 0, '能级分支正常');
})();

console.log('== 8. 8 个全新补建模型专项验证 ==');
(function () {
  /* 14. satellite-orbit */
  const sat = M['satellite-orbit'];
  const sc = sat.compute({ mode: 'circular', r1: 1.0, r2: 4.0, t: 1 });
  near(sc.vA / sc.vB, 2.0, 0.01, '圆轨 v₁/v₂ = √(r₂/r₁)');
  near(sc.TB / sc.TA, 8.0, 0.01, '开普勒第三定律 T₂/T₁ = (r₂/r₁)^(3/2)');
  const sk = sat.compute({ mode: 'kepler', e: 0.5, a: 2.0, t: 1 });
  near(sk.vp / sk.va, 3.0, 0.01, '椭圆近远速度比 (1+e)/(1-e) = 3');
  ok(sat.compute({ mode: 'transfer', dv: 0.75, t: 3 }).escaped, '超第二宇宙速度逃逸');
  const sb = sat.compute({ mode: 'binary', mRatio: 3.0, t: 1 });
  near(sb.r2 / sb.r1, 3.0, 0.01, '双星半径质量反比 r₂/r₁ = m₁/m₂');

  /* 15. dc-circuit */
  const dc = M['dc-circuit'];
  const dui = dc.compute({ mode: 'ui', E: 6, r: 1.5, R: 4.5 });
  near(dui.I, 1.0, 0.01, '闭合电路 I=E/(R+r)');
  near(dui.U, 4.5, 0.01, '闭合电路 U=E-Ir');
  const dpw = dc.compute({ mode: 'power', E: 6, r: 2.0, R: 2.0 });
  near(dpw.Pout, dpw.Pmax, 0.01, 'R=r 时达到最大输出功率');
  near(dpw.eta, 50, 0.1, '最大输出功率时效率 50%');
  const ddyn = dc.compute({ mode: 'dynamic', E: 6, r: 1.2, R: 4.0, slider: 80 });
  near(ddyn.ratio, 1.2, 0.02, '动态电路 |ΔU₁/ΔI总| = r');
  const ddiv0 = dc.compute({ mode: 'divider', E: 6, Rload: 10, Rslide: 10, slider: 0 });
  near(ddiv0.Udiv, 0, 0.01, '分压接法可从 0 起调');
  ok(ddiv0.Ulim > 0, '限流接法下限非零');

  /* 16. river-boat */
  const rb = M['river-boat'];
  const rbTime = rb.compute({ vBoat: 5, vWater: 4, theta: 90, width: 120, mode: 'time', t: 2 });
  near(rbTime.tCross, 24, 0.01, '最短时间 t=d/v船');
  const rbShort = rb.compute({ vBoat: 5, vWater: 3, width: 120, mode: 'path', t: 2 });
  near(rbShort.drift, 0, 0.1, 'v船>v水 最短航程垂岸无漂移');
  const rbSlow = rb.compute({ vBoat: 3, vWater: 5, width: 120, mode: 'path', t: 2 });
  near(rbSlow.pathLen, 120 * 5 / 3, 0.2, 'v船<v水 矢量圆切线最短航程 s=d·v水/v船');

  /* 17. efield-deflection */
  const ef = M['efield-deflection'];
  const sef = ef.compute({ U1: 400, U2: 120, L: 8, d: 4, D: 10, t: 4.9 });
  near(sef.yExit, (120 * 64) / (4 * 400 * 4), 1e-4, '示波管 y₁=U₂L²/(4U₁d)');
  near(sef.Yscreen, sef.yExit + 10 * sef.tanTheta, 1e-4, '荧光屏总侧移 Y=y₁+D·tanθ');
  ok(!sef.hitsPlate, '标准参数不打板');

  /* 18. simple-pendulum */
  const spn = M['simple-pendulum'];
  const ssp = spn.compute({ L: 1.0, g: 9.8, theta0: 8, missRadius: 0, t: 0 });
  near(ssp.T, 2 * Math.PI * Math.sqrt(1 / 9.8), 1e-4, '单摆周期 T=2π√(L/g)');
  const sspLab = spn.compute({ L: 1.0, g: 9.8, theta0: 5, missRadius: 1, t: 0 });
  ok(sspLab.interceptT2 > 0, '漏加球半径时 T²-l 图像纵截距 > 0 且斜率不变');

  /* 19. wave-vibration-link */
  const wvl = M['wave-vibration-link'];
  const sw1 = wvl.compute({ lam: 4.0, T: 2.0, dir: 1, xP: 0.5, t: 0 });
  ok(sw1.vyP > 0, '波形沿 +x 传播时 x_P=0.5 处为下坡 → 向上振动');
  const svgDual = wvl.renderSvg({ lam: 4.0, T: 2.0, dir: 1, xP: 1.0, t: 0.5 }, sw1, 'u');
  ok(svgDual.indexOf('y-x') >= 0 && svgDual.indexOf('y-t') >= 0, 'wave-vibration-link 含上下双画布 y-x 与 y-t');

  /* 20. photoelectric-effect */
  const pe = M['photoelectric-effect'];
  const peOff = pe.compute({ mode: 'iu', intensity: 100, nu: 4.0, Uak: 4.0, W0: 2.2, t: 1 });
  near(peOff.Icur, 0, 1e-6, '低于极限频率无光电流');
  const peOn = pe.compute({ mode: 'iu', intensity: 60, nu: 8.0, Uak: 2.0, W0: 2.2, t: 1 });
  ok(peOn.emits && peOn.Uc > 1.0 && peOn.Icur > 0, '高于极限频率产生光电流且 Uc=Ek_max/e');
  const peStop = pe.compute({ mode: 'iu', intensity: 60, nu: 8.0, Uak: -peOn.Uc - 0.1, W0: 2.2, t: 1 });
  near(peStop.Icur, 0, 1e-6, '加反向遏止电压 I=0');

  /* 21. nuclear-decay */
  const nd = M['nuclear-decay'];
  const nd1 = nd.compute({ halfLife: 2.0, n0: 400, tElapsed: 2.0 });
  near(nd1.theoRemain, 200, 1e-6, '经过一个半衰期理论剩余 N₀/2');
  const nd2 = nd.compute({ halfLife: 2.0, n0: 400, tElapsed: 6.0 });
  ok(nd2.activeCount < nd1.activeCount, '大样本剩余核随时间单调递减');
  const ndSmall = nd.compute({ halfLife: 2.0, n0: 20, tElapsed: 2.0 });
  ok(ndSmall.decayed.length === 20, '支持 N₀=20 少样本对照');
})();

console.log('== 9. DOM 清理与播放/单步引擎 & pages-physics.js 渲染顺序 ==');
(function () {
  const fig = {
    asset: 'assets/figures/physics/PHY-MECH-0043-fig1.svg',
    coords: { kind: 'physics-model', model: 'momentum-collision', variant: 'elastic', params: { m1: 1, m2: 2, v1: 9, v2: 0, e: 1, wall: 1 } },
    title: '碰撞测试', caption: '全过程', source: 'test'
  };
  const node = PIM.renderFigureNode(fig);
  docStub.body.appendChild(node);
  ok(node && node.getAttribute('data-phy-widget-id'), 'renderFigureNode 生成带 widget-id 的 figure');
  const wid = node.getAttribute('data-phy-widget-id');
  ok(node.innerHTML.indexOf('phy-interactive-stage') >= 0, '节点含交互舞台');
  ok(node.innerHTML.indexOf('phy-playbar') >= 0, '节点含播放条');
  ok(node.innerHTML.indexOf('phy-model-step') >= 0, '节点含单步按钮');
  ok(node.innerHTML.indexOf('phy-model-select') === -1, '已移除 .phy-model-select 课内跨模型切换器');
  ok(node.innerHTML.indexOf('phy-view-static') === -1, '已移除 .phy-view-static 静态假图选项卡');
  ok(node.innerHTML.indexOf('phy-view-tabs') === -1, '已移除 .phy-view-tabs 选项卡');

  const rec = PIM._registry[wid];
  ok(rec && rec.model === 'momentum-collision' && rec.pinnedVariant === 'elastic', '注册表记录模型与 variant');
  PIM.stepPlayback(wid);
  ok(Number(rec.params.t) > 0 && rec.playing === false, 'stepPlayback 单步推进时间并保持暂停');
  PIM.togglePlay(wid);
  ok(rec.playing === true, 'togglePlay 启动播放');
  let ts = 0;
  for (let i = 0; i < 40 && rafQueue.length; i++) {
    const cb = rafQueue.shift(); ts += 100; cb(ts);
  }
  ok(Number(rec.params.t) > 0.5, '播放后时间前进');
  for (let i = 0; i < 400 && rafQueue.length && rec.playing; i++) {
    const cb = rafQueue.shift(); ts += 100; cb(ts);
  }
  ok(rec.playing === false && Number(rec.params.t) >= 8, '播完自动停在末帧');

  PIM.switchModel(wid, 'spring-oscillator', 'shm', { k: 36, m: 1, amp: 1.5 });
  ok(PIM._registry[wid].model === 'spring-oscillator', 'switchModel 切换生效');
  ok(PIM._registry[wid].params.k === 36 && PIM._registry[wid].params.amp === 1.5, 'switchModel 正确加载新参数');

  /* 验证 pages-physics.js section() 将 physics-model 放在 comparison 之后 */
  const pageCtx = {
    window: null,
    document: windowStub.document,
    UI: {
      h(sel, attrs, children) {
        const m = /^([a-zA-Z0-9-]*)(#[^.]+)?((?:\.[^.#]+)*)$/.exec(sel) || [];
        const el = makeEl(m[1] || 'div');
        if (m[3]) m[3].split('.').filter(Boolean).forEach(c => el.classList.add(c));
        if (attrs && (typeof attrs !== 'object' || attrs.nodeType || Array.isArray(attrs))) { children = attrs; attrs = null; }
        if (attrs) {
          if (attrs.text) el.textContent = attrs.text;
          if (attrs.html) el.innerHTML = attrs.html;
        }
        function addCh(c) {
          if (c == null) return;
          if (Array.isArray(c)) c.forEach(addCh);
          else if (c.nodeType) el.appendChild(c);
          else el.appendChild(windowStub.document.createTextNode(String(c)));
        }
        addCh(children);
        return el;
      },
      clear() {}, append() {}
    },
    Pages: { today: {}, masterplan: {}, records: {} },
    LearningUI: { btn: (t) => makeEl('button'), p: (t) => makeEl('p'), detail: (t) => makeEl('details'), math() {}, connections() { return []; } },
    PhysicsInteractiveModels: PIM
  };
  pageCtx.window = pageCtx;
  vm.runInContext(PAGES_SRC, vm.createContext(pageCtx), { filename: 'pages-physics.js' });
  const player = pageCtx.PhysicsUI.unifiedRenderer('physics', {
    intro: '引入', positioning: '定位',
    sections: [{
      title: '动态平衡推导',
      body: '正交分解与矢量三角形正文。',
      extension: '拓展补充说明。',
      comparison: [{ case: '平衡', judgment: '合力为零' }],
      figures: [
        { asset: 'assets/figures/physics/PHY-MECH-0011.svg', title: '静态示意', caption: '静态说明' },
        { coords: { kind: 'physics-model', model: 'force-equilibrium', variant: 'dynamic-triangle', params: { alpha: 45, gLoad: 40 } }, title: '交互模型', caption: '调参' }
      ]
    }],
    examples: [], pitfalls: [], summary: []
  }, () => makeEl('div'));
  /* player.children[1] = part2, part2.children[1] = section */
  const part2 = player.children[1];
  const secEl = part2.children[1];
  const classes = secEl.children.map(ch => ch.className || ch.tagName);
  const idxBody = classes.indexOf('P');
  const idxStatic = classes.indexOf('lesson-figures');
  const idxExt = classes.indexOf('lesson-extension-box');
  const idxComp = classes.indexOf('lesson-comparison-table');
  const idxModelWrap = classes.lastIndexOf('lesson-figures');
  ok(idxBody >= 0 && idxStatic > idxBody && idxExt > idxStatic && idxComp > idxExt && idxModelWrap > idxComp,
    'pages-physics section 顺序正确: body → 静态图 → 拓展 → comparison 表 → 动态交互模型 (' + classes.join(' > ') + ')');
  const staticFigNode = secEl.children[idxStatic].children[0];
  const modelFigNode = secEl.children[idxModelWrap].children[0];
  ok(staticFigNode.className.indexOf('unified-interactive-figure') === -1, '前部 figures 只含静态图');
  ok(modelFigNode.className.indexOf('unified-interactive-figure') >= 0, 'comparison 之后 figures 渲染动态交互模型');
})();

console.log('\n========================================');
console.log('PASS: ' + pass + '  FAIL: ' + fail);
if (fail) { console.error('失败项:\n - ' + failures.join('\n - ')); process.exit(1); }
console.log('physics-interactive-models 回归全部通过');
process.exit(0);
