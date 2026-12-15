"""Small authored check bank, separate from the course examples and self-reports."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
QUESTIONS = []
BASE = "https://openstax.org/books/college-physics-2e/pages/"
SOURCES = {
    "relative": BASE + "3-5-addition-of-velocities",
    "motion": BASE + "2-5-motion-equations-for-constant-acceleration-in-one-dimension",
    "force": BASE + "4-3-newtons-second-law-of-motion-concept-of-a-system",
    "friction": BASE + "5-1-friction",
    "ohm": BASE + "20-2-ohms-law-resistance-and-simple-circuits",
}

def add(kid, stage, prompt, answer, explanation, options=None, unit="", calculation=None, source="motion"):
    number = 1 + sum(q["knowledge_id"] == kid for q in QUESTIONS)
    q = dict(id=f"PC-{kid}-{number}", knowledge_id=kid, stage=stage, version=1,
             type="mcq" if options else "number", prompt=prompt, answer=answer,
             explanation=explanation, unit=unit, family=f"{kid}-{number}",
             source=SOURCES[source], review={"method": "原理对照、数值重算与选项检查",
             "reviewer": "Codex", "independent_human": False, "date": "2026-09-21"})
    if options:
        q.update(options=options, option_ids=["A", "B", "C", "D"][:len(options)])
        assert answer in q["option_ids"] and len(set(options)) == len(options)
    if calculation:
        q["calculation"] = calculation
    QUESTIONS.append(q)

def num(kid, stage, prompt, answer, unit, explanation, rule, values, source="motion"):
    add(kid, stage, prompt, answer, explanation, unit=unit,
        calculation={"rule": rule, "values": values}, source=source)

def mc(kid, stage, prompt, options, answer, explanation, source="motion"):
    add(kid, stage, prompt, answer, explanation, options=options, source=source)

k = "PHY-BASE-0001"
mc(k, "initial", "研究一架客机从北京飞到上海所用的大致时间，忽略机身尺寸通常是否合理？",
   ["合理，机身尺寸对本问题的结果影响很小", "不合理，客机质量很大", "不合理，一切运动都必须考虑转动", "合理，因为客机没有体积"],
   "A", "质点近似由研究任务决定。这里关注整体位置随时间的变化，不研究机身各点的运动。")
num(k, "initial", "地面上两名骑手均向东匀速行驶，甲为15 m/s，乙为9 m/s。以东为正，甲相对乙的速度是多少？", 6, "m/s", "站在乙的参考系中，v甲/乙=15−9=+6 m/s，正号表示向东。", "difference", [15, 9], "relative")
mc(k, "delayed", "研究风车叶片尖端转一周经过的路程，能否把整个风车看成质点？",
   ["能，风车中心不移动", "不能，所求路程与叶片长度和转动有关", "能，只要风车转得慢", "不能，因为风车有质量"],
   "B", "忽略叶片长度和转动结构，就无法确定尖端的轨迹半径，因而不能这样近似。")
num(k, "delayed", "河岸观察者看到小船甲向西4 m/s，小船乙向东6 m/s。取东为正，甲相对乙的速度是多少？", -10, "m/s", "先统一符号：v甲=−4，v乙=+6。v甲/乙=−4−6=−10 m/s，即向西10 m/s。", "difference", [-4, 6], "relative")

k = "PHY-BASE-0002"
mc(k, "initial", "下列物理量中，哪一个是标量？", ["速度", "位移", "功", "力"], "C", "功有正负，但没有空间方向，是标量。正负不一定代表矢量方向。", "force")
num(k, "initial", "两个互相垂直的力分别为6 N和8 N，合力大小是多少？", 10, "N", "互相垂直时，R=√(6²+8²)=10 N。", "hypot", [6, 8], "force")
num(k, "delayed", "机器人先向东移动5 m，再向北移动12 m，总位移的大小是多少？", 13, "m", "两段位移垂直，总位移大小为√(5²+12²)=13 m，路程则是17 m。", "hypot", [5, 12])
num(k, "delayed", "取东为正。一个物体同时受向东7 N和向西10 N的两个水平力，合力的有符号分量是多少？", -3, "N", "统一正方向后相加：7+(−10)=−3 N，表示向西3 N。", "difference", [7, 10], "force")

k = "PHY-BASE-0003"
mc(k, "initial", "根据F=ma，力的国际单位N等价于哪一项？", ["kg·m/s", "kg·m/s²", "kg·m²/s²", "kg/s"], "B", "质量单位kg乘加速度单位m/s²，得到kg·m/s²。", "force")
num(k, "initial", "把72 km/h换算为m/s，数值是多少？", 20, "m/s", "72×1000÷3600=20 m/s。", "divide", [72, 3.6])
mc(k, "delayed", "表达式mv²的量纲与哪一个物理量相同？", ["力", "动量", "功率", "能量"], "D", "kg·m²/s²是能量的量纲。量纲相同只能作必要检查，不能证明公式完整正确。", "force")
num(k, "delayed", "把54 km/h换算为m/s，数值是多少？", 15, "m/s", "54÷3.6=15 m/s。", "divide", [54, 3.6])

k = "PHY-BASE-0004"
num(k, "initial", "x-t图像是一条直线，从t=0 s时x=2 m到t=3 s时x=14 m。速度是多少？", 4, "m/s", "x-t图像的斜率就是速度：(14−2)/3=4 m/s。", "slope", [14, 2, 3])
num(k, "initial", "v-t图像为直线：速度从2 m/s在3 s内均匀增加到8 m/s。这3 s内的位移是多少？", 15, "m", "位移是v-t图线与时间轴之间的有向面积：(2+8)/2×3=15 m。", "trapezoid", [2, 8, 3])
num(k, "delayed", "取向右为正。v-t图像为直线，速度从6 m/s在4 s内变为−2 m/s，加速度是多少？", -2, "m/s²", "加速度等于v-t斜率：(−2−6)/4=−2 m/s²。", "slope", [-2, 6, 4])
num(k, "delayed", "取向右为正。物体以−3 m/s匀速运动4 s，v-t图像对应的位移是多少？", -12, "m", "时间轴下方的面积取负：位移=−3×4=−12 m。", "product", [-3, 4])

k = "PHY-BASE-0005"
mc(k, "initial", "研究碰撞中两小车的总动量，选两车为系统。哪一条件能保证碰撞过程总动量守恒？",
   ["两车内力相等就足够", "系统所受合外力为零", "两车质量相等", "两车动能相同"], "B", "系统动量变化由外力冲量决定；合外力为零时总动量守恒。内力成对出现本身不能排除外力作用。", "force")
mc(k, "initial", "两个物体在光滑水平面上碰撞后粘在一起，选两物体为系统。通常哪项成立？",
   ["动量守恒，机械能不一定守恒", "动量和机械能必定都守恒", "只有动能守恒", "动量一定不守恒"], "A", "水平方向无外力冲量，动量守恒；粘连碰撞可以把部分动能转化为内能。", "force")
mc(k, "delayed", "两个宇航员在远离其他天体处相互推开，忽略外力。选两人为系统，推开过程中什么保持不变？",
   ["每个人的速度", "每个人的动量", "两人的总动量", "两人的总动能"], "C", "两人之间的力是内力，改变各自的动量，但不能改变系统总动量。", "force")
mc(k, "delayed", "粗糙水平面上的滑块逐渐停下。把滑块、地面及其热效应都纳入系统且忽略与外界的能量交换，哪项正确？",
   ["总能量减少", "机械能转化为内能，总能量守恒", "动能始终不变", "摩擦不会引起能量转化"], "B", "机械能减少不代表总能量减少；系统内的摩擦可把机械能转化为内能。", "friction")

k = "PHY-MECH-0001"
num(k, "initial", "取东为正。某人在10 s内先向东走30 m，再向西走10 m，平均速度是多少？", 2, "m/s", "位移=30−10=20 m，平均速度=20/10=2 m/s。", "netAverage", [30, 10, 10])
num(k, "initial", "某人在10 s内先走30 m，再沿原路返回10 m，平均速率是多少？", 4, "m/s", "路程=30+10=40 m，平均速率=40/10=4 m/s。", "pathAverage", [30, 10, 10])
num(k, "delayed", "取东为正。巡检机器人6 s内先向东20 m，再向西50 m，平均速度是多少？", -5, "m/s", "位移=20−50=−30 m，平均速度=−30/6=−5 m/s。", "netAverage", [20, 50, 6])
num(k, "delayed", "运动员用80 s跑完一圈400 m的跑道回到起点，平均速度的大小是多少？", 0, "m/s", "回到起点的总位移为零，所以平均速度为零；平均速率为5 m/s。", "divide", [0, 80])

k = "PHY-MECH-0002"
num(k, "initial", "物体沿直线运动，速度在4 s内由2 m/s变为14 m/s，平均加速度是多少？", 3, "m/s²", "a=(14−2)/4=3 m/s²。", "slope", [14, 2, 4])
mc(k, "initial", "某时刻物体沿正方向运动，而加速度沿负方向。紧接着的一小段时间内（尚未反向），速率如何变化？",
   ["减小", "增大", "始终不变", "立即变成零"], "A", "加速度与速度方向相反时，速率减小；负加速度不等于负速度。")
num(k, "delayed", "取向右为正。小车速度在3 s内由−8 m/s变为−2 m/s，平均加速度是多少？", 2, "m/s²", "a=[−2−(−8)]/3=+2 m/s²，小车向左运动但在减速。", "slope", [-2, -8, 3])
mc(k, "delayed", "忽略空气阻力，竖直上抛的球到达最高点时，哪项正确？", ["速度和加速度都为零", "速度为零，加速度仍竖直向下", "速度向上，加速度为零", "加速度向上"],
   "B", "最高点瞬时速度为零，但重力仍作用，加速度仍为竖直向下的g。")

k = "PHY-MECH-0003"
num(k, "initial", "小车从静止开始以3 m/s²做匀加速直线运动，4 s内位移是多少？", 24, "m", "x=½at²=½×3×4²=24 m。", "displacement", [0, 3, 4])
num(k, "initial", "车以12 m/s行驶后刹车，加速度大小恒为3 m/s²，停下后保持静止。开始刹车后6 s内走过多远？", 24, "m", "先算停车时间12/3=4 s。只有前4 s运动，路程=12²/(2×3)=24 m，不能把6 s全部代入减速公式。", "stopping", [12, 3])
num(k, "delayed", "传送车初速度4 m/s，以2 m/s²沿原方向匀加速，3 s后速度是多少？", 10, "m/s", "v=v₀+at=4+2×3=10 m/s。", "velocity", [4, 2, 3])
num(k, "delayed", "传送车初速度4 m/s，以2 m/s²沿原方向匀加速，前3 s位移是多少？", 21, "m", "x=v₀t+½at²=4×3+½×2×3²=21 m。", "displacement", [4, 2, 3])

k = "PHY-MECH-0007"
mc(k, "initial", "书静止在水平桌面上。哪一个力与“桌面对书的支持力”是一对相互作用力？",
   ["地球对书的重力", "书对桌面的压力", "桌面对地球的作用力", "书所受合力"], "B", "相互作用力属于同一次相互作用，分别作用在两个物体上。", "force")
mc(k, "initial", "球离开手后竖直上升，忽略空气阻力。在离手后的上升阶段，球受到哪些力？",
   ["重力和手向上的推力", "只有向上的推力", "只有重力", "没有力"], "C", "离手后接触已经结束，手不再施力；球继续上升不需要向上的持续推力。", "force")
mc(k, "delayed", "箱子随匀速上升的电梯运动，箱子与水平电梯地板接触且无其他接触。箱子受力是？",
   ["只有重力", "重力、支持力和向上的运动力", "重力和地板支持力", "只有支持力"], "C", "按相互作用找力。速度不产生额外的“运动力”，箱子受重力与支持力。", "force")
mc(k, "delayed", "木块在粗糙水平面上向右滑动，无其他水平接触，滑动摩擦力方向是？",
   ["向右", "向左", "竖直向上", "没有摩擦力"], "B", "滑动摩擦力阻碍接触面间的相对滑动，因而向左。", "friction")

k = "PHY-MECH-0009"
num(k, "initial", "2 kg木块在水平地面滑动，只受重力、支持力和摩擦力，动摩擦因数0.2，g=10 m/s²。滑动摩擦力大小是多少？", 4, "N", "支持力N=mg=20 N，f=μN=0.2×20=4 N。", "friction", [0.2, 2, 10], "friction")
num(k, "initial", "木箱静止在水平地面，受到3 N向右的水平推力，最大静摩擦力为5 N，无其他水平力。实际静摩擦力大小是多少？", 3, "N", "静摩擦力随平衡需要调整。木箱仍静止，实际摩擦力为3 N，不是最大值5 N。", "identity", [3], "friction")
num(k, "delayed", "4 kg滑块在水平地面滑动，只受重力、支持力和摩擦力，动摩擦因数0.3，g=10 m/s²。滑动摩擦力大小是多少？", 12, "N", "f=μmg=0.3×4×10=12 N。", "friction", [0.3, 4, 10], "friction")
num(k, "delayed", "货箱保持静止，受7 N水平拉力，最大静摩擦力为8 N，无其他水平力。实际静摩擦力大小是多少？", 7, "N", "保持静止要求合力为零，实际静摩擦力为7 N。", "identity", [7], "friction")

k = "PHY-MECH-0013"
num(k, "initial", "2 kg物体受到6 N的恒定合力，加速度大小是多少？", 3, "m/s²", "a=F合/m=6/2=3 m/s²。", "divide", [6, 2], "force")
num(k, "initial", "3 kg物体只受两个水平力：向东10 N、向西4 N，竖直方向合力为零。取东为正，加速度是多少？", 2, "m/s²", "先求合力10−4=6 N，再算a=6/3=2 m/s²。", "netAverage", [10, 4, 3], "force")
num(k, "delayed", "4 kg箱子在水平面受到向右20 N拉力、向左8 N摩擦力，竖直方向合力为零。取右为正，加速度是多少？", 3, "m/s²", "a=(20−8)/4=3 m/s²。拉力不能直接当作合力。", "netAverage", [20, 8, 4], "force")
mc(k, "delayed", "物体所受合力为零时，以下哪项一定成立？", ["物体速度为零", "物体加速度为零", "物体位移为零", "物体不受任何力"],
   "B", "由F合=ma，质量非零时加速度为零；物体可以静止，也可以匀速直线运动。", "force")

k = "PHY-EM-0018"
num(k, "initial", "温度保持不变的4 Ω欧姆电阻两端加12 V电压，电流是多少？", 3, "A", "I=U/R=12/4=3 A。", "divide", [12, 4], "ohm")
mc(k, "initial", "温度不变的欧姆电阻，电压增大为原来的2倍，电流如何变化？", ["变为原来的1/2", "不变", "变为原来的2倍", "变为原来的4倍"],
   "C", "欧姆电阻在温度不变时R不变，由I=U/R知电流也变为2倍。", "ohm")
num(k, "delayed", "一个欧姆电阻两端电压9 V，通过电流0.3 A，电阻是多少？", 30, "Ω", "R=U/I=9/0.3=30 Ω。", "divide", [9, 0.3], "ohm")
mc(k, "delayed", "温度不变时，同一欧姆电阻的电流从0.2 A变为0.4 A，它的电阻如何变化？", ["减半", "加倍", "变为零", "不变"],
   "D", "R=U/I是计算关系；在温度和材料、几何条件不变时，欧姆电阻不随电流改变。", "ohm")

def build():
    rules = {
        "identity": lambda a: a[0], "difference": lambda a: a[0]-a[1],
        "hypot": lambda a: (a[0]**2+a[1]**2)**0.5, "divide": lambda a: a[0]/a[1],
        "product": lambda a: a[0]*a[1], "slope": lambda a: (a[0]-a[1])/a[2],
        "trapezoid": lambda a: (a[0]+a[1])*a[2]/2,
        "netAverage": lambda a: (a[0]-a[1])/a[2], "pathAverage": lambda a: (a[0]+a[1])/a[2],
        "displacement": lambda a: a[0]*a[2]+a[1]*a[2]**2/2,
        "stopping": lambda a: a[0]**2/(2*a[1]), "velocity": lambda a: a[0]+a[1]*a[2],
        "friction": lambda a: a[0]*a[1]*a[2],
    }
    for q in QUESTIONS:
        if "calculation" in q:
            c = q["calculation"]
            assert abs(rules[c["rule"]](c["values"])-q["answer"]) < 1e-9, q["id"]
    data = dict(version="checks-20260921-v1", questions=QUESTIONS, sources=SOURCES)
    (ROOT / "js/data/physicsChecks.js").write_text(
        "/* Authored by tools/build_physics_checks.py; separate from course questions. */\nwindow.PHYSICS_CHECKS = " +
        json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"Physics checks: {len(QUESTIONS)} questions, {len(set(q['knowledge_id'] for q in QUESTIONS))} topics; numerical keys verified.")

if __name__ == "__main__":
    build()
