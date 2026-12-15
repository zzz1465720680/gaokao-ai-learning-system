"""Two independent, optional native linkage illustrations for BIO-GENE-0011.

The cis sample belongs only to example 1. The four-product model has its own
denominator and assumptions; the renderer never infers one model from the other.
"""

_PHASE = {
    "recombinationRate": .28,
    "gametes": ["AB", "ab", "Ab", "aB"],
    "tester": "ab",
    "offspring": ["AaBb", "aabb", "Aabb", "aaBb"],
    "states": [
        {
            "key": "cis", "label": "AB/ab · 例1拟合模型",
            "phase": "AB/ab", "homologs": ["AB", "ab"],
            "parental": ["AB", "ab"], "probabilities": [.36, .36, .14, .14],
            "sampleCounts": [355, 365, 145, 135],
            "description": "模型一，例1相位AB/ab：A与B同在一条同源染色体上，a与b在另一条上。固定拟合r=0.28，AB、ab为亲本型，各0.36；Ab、aB为重组型，各0.14。测交亲本aabb只提供ab；AB+ab→AaBb，ab+ab→aabb，Ab+ab→Aabb，aB+ab→aaBb。原样本仍为355、365、145、135，共1000；拟合概率不改写观察计数。",
        },
        {
            "key": "trans", "label": "Ab/aB · 另设同r模型",
            "phase": "Ab/aB", "homologs": ["Ab", "aB"],
            "parental": ["Ab", "aB"], "probabilities": [.14, .14, .36, .36],
            "sampleCounts": None,
            "description": "模型一的另设比较：已知相位Ab/aB，并另给同样的r=0.28；没有为这个相位提供观察样本。A与b同在一条同源染色体上，a与B在另一条上。Ab、aB为亲本型，各0.36；AB、ab为重组型，各0.14。测交亲本aabb只提供ab；AB+ab→AaBb，ab+ab→aabb，Ab+ab→Aabb，aB+ab→aaBb。相位改变亲本/重组分类，不改变配子与完整子代基因型的对应。",
        },
    ],
}

_MEIOSIS = {
    "phase": "Ab/aB", "cells": 160, "productsPerCell": 4,
    "allowedCrossovers": [0, 1], "defaultState": 1,
    "gametes": ["Ab", "aB", "AB", "ab"],
    "zeroProducts": [2, 2, 0, 0], "singleProducts": [1, 1, 1, 1],
    "zeroProductRows": ["Ab", "Ab", "aB", "aB"],
    "singleProductRows": ["Ab", "ab", "AB", "aB"],
    "exchange": "一次互换涉及两条非姐妹染色单体：在A/a与B/b之间交叉接回，交换交叉点一侧的对应片段。图中交换的是从交叉点直到右端的整段，不是只挖出两位点之间的一小段；另外两条染色单体不变。实线、虚线及字母共同标明片段来源，交叉连线只示连接关系，不按真实形态或距离绘制。",
    "conditions": [
        "模型二独立于上方r=0.28的测交概率模型：相位固定为Ab/aB，160个细胞，每个细胞全部四个单倍体产物都保留。这里统计的是产物，不是测交子代。",
        "只允许两位点之间零次或一次非姐妹染色单体互换，无基因转换、选择或产物丢失，各产物机会相同。不能套用于只保留一个功能性卵细胞的情形。",
        "一个零次互换细胞给Ab、Ab、aB、aB；一个一次互换细胞给Ab、aB、AB、ab。因此一次互换只让四个产物中的两个重组。",
        "本模型中f为互换细胞数/全部细胞数，r为重组产物数/全部产物数；r=2fN/(4N)=f/2。允许多次互换或改变保留条件后，不能自动沿用这个换算。",
        "同一对同源染色体上的两个位点，也能在每细胞恰有一次题设互换的构造中得到r=50%；两点比例不能唯一判定染色体位置。",
    ],
    "states": [],
}

for _single, _label in [(0, "0个一次互换 · 对照"), (56, "56个一次互换 · 例2"), (160, "160个一次互换 · 边界")]:
    _zero = _MEIOSIS["cells"] - _single
    _zero_counts = [_zero * n for n in _MEIOSIS["zeroProducts"]]
    _single_counts = [_single * n for n in _MEIOSIS["singleProducts"]]
    _totals = [a + b for a, b in zip(_zero_counts, _single_counts)]
    _f, _r = _single / 160, (2 * _single) / 640
    _MEIOSIS["states"].append({
        "key": "single-" + str(_single), "label": _label,
        "zeroCells": _zero, "singleCells": _single,
        "zeroCounts": _zero_counts, "singleCounts": _single_counts,
        "totals": _totals, "totalProducts": 640, "recombinantProducts": 2 * _single,
        "exchangeCellFraction": _f, "recombinationRate": _r,
        "description": f"模型二，相位Ab/aB：{_zero}个零次互换细胞和{_single}个一次互换细胞，共160个细胞，全部640个产物保留。Ab={_totals[0]}，aB={_totals[1]}，AB={_totals[2]}，ab={_totals[3]}。互换细胞比例f={_single}/160={_f:.1%}；重组率r={2*_single}/640={_r:.1%}。只在本零次或一次模型中有r=f/2。" + ("四类各160、r=50%，但两个位点仍在同一对同源染色体上；这不能唯一证明不同染色体。" if _single == 160 else ""),
    })

LINKAGE_VISUALS = {
    "BIO-GENE-0011": {
        "kind": "linkage-phase-products", "exampleNumber": 2,
        "title": "两个独立模型：相位概率与四产物清点",
        "description": "先切换已知相位，观察同一r如何对应不同亲本型；再单独清点一次互换留下的四个产物。上下两图分别有自己的假设与分母，按钮只改变图示。",
        "phaseModel": _PHASE, "meiosisModel": _MEIOSIS,
    },
}
