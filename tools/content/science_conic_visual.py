"""Exact conic/line cases: check the elimination degree before its discriminant.

The equal-unit drawing window is finite. Hyperbola samples stop at its edges;
these endpoints are not intersections or points at infinity.
"""

from math import sqrt


def _line(intercept):
    return [{"x": -5, "y": -5 + intercept}, {"x": 5 - intercept, "y": 5}]


def _branch(sign):
    return [
        {"x": sign * sqrt(4 + y * y), "y": y}
        for y in [sqrt(21) * (i / 120 - 1) for i in range(241)]
    ]


CONIC_VISUALS = {
    "MATH-AG-0014": {
        "kind": "conic-line-intersections",
        "exampleNumber": 2,
        "title": "先看消元次数，再看交点：一个有限交点未必相切",
        "description": "连接例1与例2：在相同的等单位坐标中切换两个明确不同的模型。模型A是椭圆与斜率为1的直线，模型B是双曲线与斜率为1的直线。比较消元后的实际次数、有限交点个数和点处真正的切线，不能把不同模型的判据直接照搬。",
        "axes": {"xMin": -5, "xMax": 5, "yMin": -5, "yMax": 5, "ticks": [-4, -2, 0, 2, 4]},
        "window": "五种状态共用窗口 −5 ≤ x ≤ 5、−5 ≤ y ≤ 5，横纵轴每1单位等长。窗口边缘不是定义域端点；直线与双曲线在窗口外继续，箭头只表示延伸方向，不表示额外交点或无穷远点。椭圆是完整闭曲线。",
        "limitation": "有限交点总数由联立方程在全体实数中的解确定，不能只数窗口里的点。图示用于对照，交点、相切和无解结论均须用方程证明；只有消元后确为二次方程，才能使用二次判别式。",
        "models": {
            "ellipse": {
                "label": "模型A · 椭圆", "equation": "x²/9 + y²/4 = 1", "family": "y = x + m",
                "curve": {"kind": "ellipse", "cx": 0, "cy": 0, "rx": 3, "ry": 2},
                "elimination": "13x² + 18mx + 9m² − 36 = 0；二次项系数恒为13。Δ = 144(13 − m²)，可用判别式判断实交点数。",
            },
            "hyperbola": {
                "label": "模型B · 双曲线", "equation": "x² − y² = 4", "family": "y = x + b",
                "curve": {"kind": "hyperbola", "branches": [_branch(-1), _branch(1)]},
                "elimination": "−2bx − b² = 4。b ≠ 0 时为一次方程，只有一个有限交点；b = 0 时成为0 = 4，矛盾无解。二次项在消元中抵消，不能套二次判别式。",
            },
        },
        "conditions": [
            "两个模型的直线斜率都为1。切线指曲线在所示有限点的局部切线；双曲线的渐近线不是在某个有限点的切线。",
            "模型A在 m = √13 时，重根给出 T（−9/√13，4/√13）。椭圆切线式 x₀x/9 + y₀y/4 = 1 化为 y = x + √13，验证该直线确为切线。",
            "模型B在 P（−2，0）处，双曲线切线式 x₀x − y₀y = 4 化为 x = −2。其方向竖直；y = x + 2 的方向斜率为1，所以虽只有一个有限交点，也不相切。",
            "模型B在 b = 0 时，y = x 是渐近线；代入恒得 x² − x² = 0，与4矛盾，因此全体实数中无有限交点。不能把无穷远处补算成一个点。",
        ],
        "states": [
            {
                "key": "ellipse-two", "label": "椭圆 · m = 2", "model": "ellipse", "parameter": 2,
                "lineEquation": "y = x + 2", "lineEnds": _line(2),
                "polynomial": [13, 36, 0], "degree": 2,
                "eliminationLines": ["13x² + 36x = 0"], "degreeLabel": "实际次数：2（二次）",
                "discriminant": 1296, "discriminantLabel": "Δ = 1296 > 0",
                "intersections": [
                    {"key": "A", "x": 0, "y": 2, "exact": "A（0，2）", "labelDx": -.4, "labelDy": .35},
                    {"key": "B", "x": -36 / 13, "y": -10 / 13, "exact": "B（−36/13，−10/13）", "labelDx": -.55, "labelDy": .4},
                ],
                "isTangent": False, "actualTangent": None,
                "verdictLines": ["两个不同的实根", "对应两个不同的有限交点。"],
                "description": "模型A，m = 2：消元为13x² + 36x = 0，实际为二次方程，Δ = 1296 > 0。两个有限交点是 A（0，2）和 B（−36/13，−10/13），直线与椭圆相交于两点，不相切。",
            },
            {
                "key": "ellipse-tangent", "label": "椭圆 · m = √13", "model": "ellipse", "parameter": sqrt(13),
                "lineEquation": "y = x + √13", "lineEnds": _line(sqrt(13)),
                "polynomial": [13, 18 * sqrt(13), 81], "degree": 2,
                "eliminationLines": ["13x² + 18√13 x + 81 = 0"], "degreeLabel": "实际次数：2（二次）",
                "discriminant": 0, "discriminantLabel": "Δ = 0（一个二重根）",
                "intersections": [{"key": "T", "x": -9 / sqrt(13), "y": 4 / sqrt(13), "exact": "T（−9/√13，4/√13）", "labelDx": -.55, "labelDy": .4}],
                "isTangent": True, "actualTangent": None,
                "verdictLines": ["一个二重根，对应一个有限交点。", "切线式验证：当前直线确为切线。"],
                "description": "模型A，m = √13：消元为13x² + 18√13 x + 81 = 0，实际为二次方程，Δ = 0。唯一有限交点 T（−9/√13，4/√13）对应一个二重根；椭圆切线式化为 y = x + √13，所以当前直线确实相切。",
            },
            {
                "key": "ellipse-none", "label": "椭圆 · m = 4", "model": "ellipse", "parameter": 4,
                "lineEquation": "y = x + 4", "lineEnds": _line(4),
                "polynomial": [13, 72, 108], "degree": 2,
                "eliminationLines": ["13x² + 72x + 108 = 0"], "degreeLabel": "实际次数：2（二次）",
                "discriminant": -432, "discriminantLabel": "Δ = −432 < 0",
                "intersections": [], "isTangent": False, "actualTangent": None,
                "verdictLines": ["全体实数中无根。", "直线与椭圆没有有限交点。"],
                "description": "模型A，m = 4：消元为13x² + 72x + 108 = 0，实际为二次方程，Δ = −432 < 0。联立方程在全体实数中无解，直线与椭圆没有有限交点。",
            },
            {
                "key": "hyperbola-one", "label": "双曲线 · b = 2", "model": "hyperbola", "parameter": 2,
                "lineEquation": "y = x + 2", "lineEnds": _line(2),
                "polynomial": [0, -4, -8], "degree": 1,
                "eliminationLines": ["−4x − 4 = 4", "即 −4x − 8 = 0"], "degreeLabel": "实际次数：1（一次）",
                "discriminant": None, "discriminantLabel": "二次判别式不适用",
                "intersections": [{"key": "P", "x": -2, "y": 0, "exact": "P（−2，0）", "labelDx": -.6, "labelDy": .55}],
                "isTangent": False,
                "actualTangent": {"equation": "x = −2", "normal": [1, 0], "ends": [{"x": -2, "y": -5}, {"x": -2, "y": 5}]},
                "verdictLines": ["只有一个有限交点，仍不相切。", "P 处真正的切线：x = −2（竖直）。", "当前直线斜率为1，方向不同。"],
                "description": "模型B，b = 2：二次项抵消，消元为 −4x − 4 = 4，即 −4x − 8 = 0，实际为一次方程，二次判别式不适用。唯一有限交点是 P（−2，0），但该点真正的切线是竖直直线 x = −2，和当前直线 y = x + 2 方向不同，所以不相切。",
            },
            {
                "key": "hyperbola-asymptote", "label": "双曲线 · b = 0", "model": "hyperbola", "parameter": 0,
                "lineEquation": "y = x", "lineEnds": _line(0),
                "polynomial": [0, 0, -4], "degree": 0,
                "eliminationLines": ["0 = 4（即 −4 = 0）"], "degreeLabel": "实际次数：0（非零常数）",
                "discriminant": None, "discriminantLabel": "矛盾式；二次判别式不适用",
                "intersections": [], "isTangent": False, "actualTangent": None,
                "verdictLines": ["y = x 是双曲线的渐近线。", "0 = 4 矛盾，没有有限交点。", "无穷远处不补算交点。"],
                "description": "模型B，b = 0：消元为0 = 4，即非零常数式 −4 = 0，实际次数为0，矛盾无解，二次判别式不适用。当前直线 y = x 是双曲线的一条渐近线，在全体实数中没有有限交点；不能把无穷远处算成一个点。",
            },
        ],
    }
}
