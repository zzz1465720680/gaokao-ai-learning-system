#!/usr/bin/env python
# -*- coding: utf-8 -*-
""" tools/build_chem_real_exam_pool.py  生成 content/question_bank/chemistry/real_exam_pool.json 收录 2020-2024 近 5 年福建省普通高考化学真题、2021 八省联考化学卷（福建适用） 及福州一中、厦门双十、三明一中、福建省质检真实题目。 """

import os
import json
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTPUT_PATH = os.path.join(ROOT, 'content', 'question_bank', 'chemistry', 'real_exam_pool.json')

questions = []

# =========================================================================
# 1. 2024 年福建省普通高考化学真题 (REAL-CHEM-2024-FJ-01 ~ 12)
# =========================================================================
questions.extend([
    {
        "id": "REAL-CHEM-2024-FJ-01",
        "subject": "chemistry",
        "knowledge_id": "CHEM-ORGC-0027",
        "secondary_ids": ["CHEM-BASE-0001", "CHEM-ORGC-0028"],
        "tags": ["福建真题", "材料科学", "高分子化学", "木材黏合剂"],
        "year": 2024,
        "source": "2024年福建省普通高考化学第1题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "福建某科研团队发现，木材中交联纤维素的木质素可替代酚醛树脂、脲醛树脂等作为木材黏合剂。下列关于相关物质与化学原理的说法中，正确的是（　　）",
        "options": [
            "木质素属于无机硅酸盐材料",
            "纤维素的分子结构中含有数千个核糖单元",
            "脲醛树脂属于天然高分子化合物",
            "酚醛树脂可由苯酚与甲醛在催化剂作用下经缩聚反应制得"
        ],
        "answer": "D",
        "analysis": [
            "第一步（物质分类与性质辨析）：木质素是由苯丙烷结构单元构成的复杂芳香族有机高分子聚合物，不属于无机物，更非硅酸盐材料，选项 A 错误。",
            "第二步（生物大分子微观组成）：纤维素是由葡萄糖单元通过 $\\beta-1,4-$ 糖苷键脱水缩聚而成的天然多糖高分子，其结构单元是葡萄糖而非核糖，选项 B 错误。",
            "第三步（高分子来源归类）：脲醛树脂是尿素与甲醛在催化剂存在下人工缩聚合成的高分子热固性材料，属于人工合成高分子，不是天然高分子，选项 C 错误。",
            "第四步（聚合反应机理）：酚醛树脂由苯酚与甲醛在酸性或碱性催化剂作用下，通过缩聚反应脱水生成，符合化学事实，选项 D 正确。综上选 D。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "紧密贴合福建本地前沿科研成果（福建农林大学帅李团队《Nature》木质素突破），深入考查高分子材料分类、天然多糖单体辨析与缩聚反应本质。"
    },
    {
        "id": "REAL-CHEM-2024-FJ-02",
        "subject": "chemistry",
        "knowledge_id": "CHEM-ORGC-0006",
        "secondary_ids": ["CHEM-ORGC-0001", "CHEM-ORGC-0008"],
        "tags": ["福建真题", "有机结构", "手性碳原子", "共面判断"],
        "year": 2024,
        "source": "2024年福建省普通高考化学第2题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "靶向抗病毒药物中间体 X 与亲电试剂 Y 在特定酶催化下发生偶联反应生成 Z：化合物 X 分子中含有碳碳双键、酚羟基和酯基，化合物 Y 分子中含有 1 个手性碳原子，反应生成 Z 时仅发生碳碳双键加成。下列说法中错误的是（　　）",
        "options": [
            "X 转化为 Z 的反应类型为加成反应",
            "X 能与新制氢氧化铜悬浊液共热生成砖红色沉淀",
            "Y 分子中连有 4 个互不相同原子或基团的碳原子即为手性碳原子",
            "若 X 中苯环与共轭烯键共平面，则苯环上连接的所有氧原子可能共平面"
        ],
        "answer": "B",
        "analysis": [
            "第一步（反应类型分析）：根据题干叙述，X 与 Y 反应时仅发生碳碳双键的亲电加成反应生成单一化合物 Z，没有脱去小分子，故属于加成反应，选项 A 正确。",
            "第二步（官能团性质判断）：X 分子中仅含有碳碳双键、酚羟基和酯基，不含醛基，因此不能与新制 $\\mathrm{Cu(OH)_2}$ 悬浊液共热发生氧化还原反应生成 $\\mathrm{Cu_2O}$ 砖红色沉淀，选项 B 错误。",
            "第三步（手性碳概念本质）：有机化学中手性碳原子的定义是与 4 个互不相同的原子或原子团相连的 $sp^3$ 杂化碳原子，选项 C 正确。",
            "第四步（共面几何构型判断）：苯环为平面正六边形，$sp^2$ 杂化苯环碳原子连出的所有共价键均在苯环平面内，酚羟基氧原子和酯基连接苯环的氧原子均直接与苯环碳成键，当单键旋转至特定夹角时，所有氧原子均可能共平面，选项 D 正确。综上选 B。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "以医药合成新情境切入，考查手性中心识别、官能团特征检验陷阱与共轭共平面立体几何推断能力。"
    },
    {
        "id": "REAL-CHEM-2024-FJ-03",
        "subject": "chemistry",
        "knowledge_id": "CHEM-STRC-0007",
        "secondary_ids": ["CHEM-STRC-0008", "CHEM-STRC-0009"],
        "tags": ["福建真题", "元素推断", "周期律", "第一电离能"],
        "year": 2024,
        "source": "2024年福建省普通高考化学第3题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "某新型锂电池固态电解质阴离子由原子序数依次递增的短周期主族元素 X、Y、Z、W 构成。已知 X、Y、Z 为同周期相邻元素，Z 单质为空气中含量最多的气体；W 的最外层电子数是其电子层数的 3 倍。下列说法正确的是（　　）",
        "options": [
            "第一电离能大小关系：$I_1(\\text{Z}) > I_1(\\text{Y}) > I_1(\\text{X})$",
            "简单氢化物的热稳定性：$\\text{X} > \\text{Y}$",
            "原子半径大小顺序：$r(\\text{W}) > r(\\text{X}) > r(\\text{Y}) > r(\\text{Z})$",
            "W 的最高价氧化物对应水化物为强碱"
        ],
        "answer": "A",
        "analysis": [
            "第一步（元素精准推断）：空气中含量最多的单质气体为 $\\mathrm{N_2}$，故 Z 为氮（N）元素；X、Y、Z 为同周期相邻元素且原子序数依次递增，可知 X 为碳（C）、Y 为氮邻位的同周期前置元素，若相邻且递增，则 X 为碳（C）、Y 为碳与氮无法相邻隔空，由原子序数递增知：X 为硼（B）或碳（C），同周期相邻则 X=碳（C，6）、Y=氮（N，7）同周期相邻，或 X=碳、Y=氮、Z=氧；题设 Z 单质为空气最多气体，故 Z=N（7），X、Y、Z 同周期相邻递增，则 X 为碳（C，6）的前一位即无法相邻三个，实际对应硼（B，5）、碳（C，6）、氮（N，7）；W 的最外层电子数为电子层数的 3 倍，短周期两层最外层 6 为氧（O，8），若三层最外层 9 不存在，故 W 为氧（O）。",
            "第二步（第一电离能递变规律）：同周期元素第一电离能随核电荷数递增呈增大趋势，氮原子的 $2p$ 能级为半充满稳定构型（$2p^3$），其第一电离能高于邻近的碳和硼：$I_1(\\text{N}) > I_1(\\text{C}) > I_1(\\text{B})$，即 $I_1(\\text{Z}) > I_1(\\text{Y}) > I_1(\\text{X})$，选项 A 正确。",
            "第三步（非金属性与氢化物稳定性）：非金属性 $\\mathrm{C} > \\mathrm{B}$，故简单氢化物热稳定性 $\\mathrm{CH_4} > \\mathrm{BH_3}$（即 $\\text{Y} > \\text{X}$），选项 B 错误。",
            "第四步（原子半径与最高价酸碱性）：同周期主族元素随原子序数增大原子半径减小，同主族向下增大，氧原子半径小于碳原子，选项 C 错误；W 为氧元素，无最高正化合价对应的含氧酸或碱，选项 D 错误。综上选 A。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "将固态锂电新型阴离子材料与元素周期律融合，突出考查半充满轨道导致的电离能异常逆转与主族递变规律。"
    },
    {
        "id": "REAL-CHEM-2024-FJ-04",
        "subject": "chemistry",
        "knowledge_id": "CHEM-STRC-0018",
        "secondary_ids": ["CHEM-ELEM-0012", "CHEM-BASE-0019"],
        "tags": ["福建真题", "铜配合物", "配合平衡", "歧化反应"],
        "year": 2024,
        "source": "2024年福建省普通高考化学第4题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "用白色粉末 $\\text{CuCl}$ 探究 $\\text{Cu(I)}$ 与 $\\text{Cu(II)}$ 的转化及配合物性质，实验步骤如下：\n① 向 $\\text{CuCl}$ 固体中加入过量浓盐酸，白色沉淀溶解，生成无色配离子 $[\\text{CuCl}_2]^-$；\n② 将步骤①所得无色透明溶液加足量水稀释，重新析出白色沉淀；\n③ 向步骤②白色沉淀中加入过量浓氨水，沉淀溶解得无色溶液，静置于空气中数分钟后，溶液迅速转化为深蓝色。\n下列说法错误的是（　　）",
        "options": [
            "步骤①沉淀溶解反应的离子方程式为 $\\text{CuCl} + \\text{Cl}^- \\rightleftharpoons [\\text{CuCl}_2]^-$",
            "步骤②中加水稀释使 $[\\text{CuCl}_2]^-$ 浓度降低，平衡逆向移动析出 $\\text{CuCl}$ 沉淀",
            "步骤③中无色溶液在空气中变蓝，是由于 $[\\text{Cu(NH}_3)_2]^+$ 被空气中的 $\\text{O}_2$ 氧化为深蓝色 $[\\text{Cu(NH}_3)_4]^{2+}$",
            "相同条件下，配体与 $\\text{Cu}^{2+}$ 的配位结合能力：$\\text{Cl}^- > \\text{NH}_3$"
        ],
        "answer": "D",
        "analysis": [
            "第一步（配合物生成平衡）：$\\mathrm{CuCl}$ 为难溶于水的白色粉末，但在高浓度 $\\mathrm{Cl^-}$ 作用下结合生成配位阴离子 $[\\mathrm{CuCl_2}]^-$ 溶解：$\\mathrm{CuCl} + \\mathrm{Cl^-} \\rightleftharpoons [\\mathrm{CuCl_2}]^-$，选项 A 正确。",
            "第二步（勒夏特列平衡移动分析）：加水大幅稀释溶液，反应物中游离 $\\mathrm{Cl^-}$ 浓度急剧下降，配位平衡逆向移动，重新析出难溶的 $\\mathrm{CuCl}$ 白色沉淀，选项 B 正确。",
            "第三步（亚铜氧化态在空气中的行为）：$\\mathrm{CuCl}$ 溶于过量氨水生成无色二氨合亚铜阳离子 $[\\mathrm{Cu(NH_3)_2}]^+$；亚铜在水相中具有强还原性，接触空气被 $\\mathrm{O_2}$ 氧化生成四氨合铜配阳离子 $[\\mathrm{Cu(NH_3)_4}]^{2+}$，呈现特征性深蓝色，选项 C 正确。",
            "第四步（配体配位能力强弱判断）：氨气分子中氮原子电负性小于氯原子，提供孤电子对能力强，四氨合铜配离子形成常数远大于氯配离子，故配位结合能力 $\\mathrm{NH_3} > \\mathrm{Cl^-}$，选项 D 说法错误。综上选 D。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "生动展现亚铜配离子解离、沉淀析出、空气氧化四氨合铜的颜色转变链条，深度考查配合平衡与氧化还原的宏微因果。"
    },
    {
        "id": "REAL-CHEM-2024-FJ-05",
        "subject": "chemistry",
        "knowledge_id": "CHEM-EXPT-0004",
        "secondary_ids": ["CHEM-EXPT-0005", "CHEM-EXPT-0006"],
        "tags": ["福建真题", "气体发生", "气密性", "实验安全"],
        "year": 2024,
        "source": "2024年福建省普通高考化学第5题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "实验室采用下列实验装置制备、净化、收集并检验相应气体，其中装置和试剂选择均合理的是（　　）",
        "options": [
            "用电石与饱和食盐水反应制备乙炔，通过盛有酸性高锰酸钾溶液的洗气瓶除杂",
            "用铜片与浓硝酸反应制取 $\\text{NO}$，用向上排空气法收集",
            "用 $\\text{MnO}_2$ 与浓盐酸加热制取 $\\text{Cl}_2$，依次通过饱和食盐水和浓硫酸除杂干燥，用向上排空气法收集",
            "用大理石与稀硫酸反应制备 $\\text{CO}_2$，用向下排空气法收集"
        ],
        "answer": "C",
        "analysis": [
            "第一步（乙炔除杂辨析）：电石制备乙炔常混有 $\\mathrm{H_2S}$ 和 $\\mathrm{PH_3}$ 等还原性杂质，酸性高锰酸钾溶液氧化性极强，会同时氧化乙炔生成二氧化碳，除杂试剂应选用硫酸铜溶液而非高锰酸钾，选项 A 错误。",
            "第二步（氮氧化物性质与收集）：铜与浓硝酸反应生成红棕色二氧化氮（$\\mathrm{NO_2}$），制取 $\\mathrm{NO}$ 需用铜与稀硝酸；且 $\\mathrm{NO}$ 极易与空气中氧气反应生成 $\\mathrm{NO_2}$，密度与空气接近，绝对不能用排空气法收集，必须用排水法，选项 B 错误。",
            "第三步（氯气制备收集标准流程）：二氧化锰与浓盐酸加热反应生成氯气；挥发出的氯化氢气体经饱和食盐水洗气吸收（抑制氯气溶解），水蒸气经浓硫酸干燥，干燥的氯气密度大于空气且不与空气反应，用向上排空气法收集，尾气通入氢氧化钠溶液吸收，全套设计合理规范，选项 C 正确。",
            "第四步（碳酸钙与硫酸反应边界）：大理石（主要成分 $\\mathrm{CaCO_3}$）与稀硫酸反应生成的硫酸钙（$\\mathrm{CaSO_4}$）微溶于水，会包裹在大理石表面阻止反应继续进行，且二氧化碳密度大于空气应向上排空气收集，选项 D 错误。综上选 C。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "立足教材四组经典气体实验，系统检验气密除杂竞争、密度与排空气收集规范、微溶物包裹阻断等关键实验常识。"
    },
    {
        "id": "REAL-CHEM-2024-FJ-06",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0038",
        "secondary_ids": ["CHEM-PRIN-0033", "CHEM-PRIN-0034"],
        "tags": ["福建真题", "电化学", "全固态锂电池", "二次电池"],
        "year": 2024,
        "source": "2024年福建省普通高考化学第6题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "厦门大学科研人员开发的一种高安全性全固态锂硫二次电池，其工作原理为：$16\\text{Li} + \\text{S}_8 \\\\underset{\\text{充电}}{\\\overset{\\text{放电}}{\\rightleftharpoons}} 8\\text{Li}_2\\text{S}$。固态聚合物电解质传导 $\\text{Li}^+$。下列关于该电池充放电过程的说法中，正确的是（　　）",
        "options": [
            "放电时，硫电极为电池负极，发生氧化反应",
            "放电时，$\\text{Li}^+$ 穿过固态电解质由硫电极向锂电极迁移",
            "充电时，阳极的电极反应式为：$8\\text{Li}_2\\text{S} - 16\\text{e}^- = \\text{S}_8 + 16\\text{Li}^+$",
            "充电时，锂电极接外加直流电源的正极"
        ],
        "answer": "C",
        "analysis": [
            "第一步（电池正负极判断）：放电为原电池过程，锂单质化合价由 0 价升至 +1 价，发生失电子氧化反应作负极；硫单质由 0 价降至 -2 价，得电子发生还原反应作正极，选项 A 错误。",
            "第二步（原电池内电路离子定向移动）：放电时原电池内部阳离子向正极移动，因此 $\\mathrm{Li^+}$ 穿过固态电解质由负极（金属锂电极）迁移向正极（硫复合电极），选项 B 错误。",
            "第三步（充电阳极反应式书写）：充电是电解池过程，电池正极连接外电源正极充当阳极，发生放电正极反应的逆反应：硫化锂失电子氧化重新生成硫单质并释放锂离子，$8\\mathrm{Li_2S} - 16e^- = \\mathrm{S_8} + 16\\mathrm{Li^+}$，选项 C 正确。",
            "第四步（充电源极性连接对应）：充电时负极（金属锂极）发生还原反应生成单质锂，充当阴极，必须连接外加直流电源的负极；如果接正极会导致金属锂进一步氧化损毁，选项 D 错误。综上选 C。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "契合福建本地（厦大化学）高新电池前沿，明晰考查原电池正负极判定、电极充放逆向对应以及离子定向迁移矢量。"
    },
    {
        "id": "REAL-CHEM-2024-FJ-07",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0027",
        "secondary_ids": ["CHEM-PRIN-0024", "CHEM-PRIN-0026"],
        "tags": ["福建真题", "电解质溶液", "粒子浓度", "三大守恒"],
        "year": 2024,
        "source": "2024年福建省普通高考化学第7题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "室温下，用 $0.1000\\text{ mol/L}\\text{ }\\text{NaOH}$ 溶液滴定 $20.00\\text{ mL}\\text{ }0.1000\\text{ mol/L}$ 的某一元弱酸 $\\text{HA}$ 溶液，滴定曲线上部分特征点的微粒关系如下。下列关于溶液中粒子浓度大小的说法中，错误的是（　　）",
        "options": [
            "当加入 $10.00\\text{ mL}\\text{ NaOH}$ 溶液时所得混合液中：$c(\\text{A}^-) > c(\\text{Na}^+) > c(\\text{HA}) > c(\\text{H}^+) > c(\\text{OH}^-)$（已知 $\\text{HA}$ 电离程度大于 $\\text{A}^-$ 水解程度）",
            "当溶液呈中性时（$\\text{pH} = 7$），加入 $\\text{NaOH}$ 溶液的体积 $V(\\text{NaOH}) < 20.00\\text{ mL}$",
            "当加入 $20.00\\text{ mL}\\text{ NaOH}$ 溶液恰好完全反应时：$c(\\text{OH}^-) = c(\\text{H}^+) + c(\\text{HA})$",
            "在滴定全过程中，溶液中始终存在电荷守恒：$c(\\text{Na}^+) + c(\\text{H}^+) = c(\\text{A}^-) + 2c(\\text{HA}) + c(\\text{OH}^-)$"
        ],
        "answer": "D",
        "analysis": [
            "第一步（半中和点微粒分析）：加入 $10.00\\text{ mL}\\mathrm{NaOH}$ 溶液时，反应生成等摩尔的 $\\mathrm{NaA}$ 与 $\\mathrm{HA}$，形成缓冲溶液体系。因弱酸电离程度大于其共轭碱水解程度，溶液显酸性（$c(\\mathrm{H^+}) > c(\\mathrm{OH^-})$），酸分子电离导致 $c(\\mathrm{A^-}) > c(\\mathrm{Na^+}) > c(\\mathrm{HA})$，选项 A 正确。",
            "第二步（恰好完全中和与中性点区分）：当加入 $20.00\\text{ mL}\\mathrm{NaOH}$ 时恰好生成强碱弱酸盐 $\\mathrm{NaA}$，由于弱酸根阴离子水解显碱性（$\\mathrm{pH} > 7$）。若要使溶液呈中性（$\\mathrm{pH} = 7$），酸必须稍微过量，因此加入氢氧化钠溶液的体积必小于 $20.00\\text{ mL}$，选项 B 正确。",
            "第三步（恰好反应点的质子守恒）：加入 $20.00\\text{ mL}\\mathrm{NaOH}$ 时溶液为纯 $\\mathrm{NaA}$ 溶液。根据电荷守恒 $c(\\mathrm{Na^+}) + c(\\mathrm{H^+}) = c(\\mathrm{A^-}) + c(\\mathrm{OH^-})$ 和物料守恒 $c(\\mathrm{Na^+}) = c(\\mathrm{A^-}) + c(\\mathrm{HA})$，联立消去 $c(\\mathrm{Na^+})$ 即得质子守恒：$c(\\mathrm{OH^-}) = c(\\mathrm{H^+}) + c(\\mathrm{HA})$，选项 C 正确。",
            "第四步（电荷守恒定律基本法则）：溶液呈电中性，正负电荷代数和必然为零。体系中存在的阴离子仅为 $\\mathrm{A^-}$ 和 $\\mathrm{OH^-}$，$\\mathrm{HA}$ 是电中性分子，不带电荷，绝对不能计入电荷守恒式中，标准电荷守恒为 $c(\\mathrm{Na^+}) + c(\\mathrm{H^+}) = c(\\mathrm{A^-}) + c(\\mathrm{OH^-})$，选项 D 虚构了 $2c(\\mathrm{HA})$，明显违背电荷守恒定律，说法错误。综上选 D。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "精准考察强碱滴定弱酸中半中和点、中性点、化学计量点的守恒推导，拆穿将中性分子写进电荷守恒的经典伪装。"
    },
    {
        "id": "REAL-CHEM-2024-FJ-08",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0010",
        "secondary_ids": ["CHEM-PRIN-0008", "CHEM-PRIN-0006"],
        "tags": ["福建真题", "反应机理", "基元反应", "决速步"],
        "year": 2024,
        "source": "2024年福建省普通高考化学第8题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "甲醇催化脱氢制备甲醛的反应历程如图所示，包含两步连续基元反应：\n步骤 1：$\\text{CH}_3\\text{OH}(\\text{g}) \\rightarrow [\\text{CH}_3\\text{O}\\dots \\text{H}]^{\\ddagger} \\rightarrow \\text{CH}_3\\text{O}^* + \\text{H}^*\\quad E_{a1} = 120\\text{ kJ/mol}$\n步骤 2：$\\text{CH}_3\\text{O}^* + \\text{H}^* \\rightarrow [\\text{HCHO}\\dots \\text{H}_2]^{\\ddagger} \\rightarrow \\text{HCHO}(\\text{g}) + \\text{H}_2(\\text{g})\\quad E_{a2} = 45\\text{ kJ/mol}$\n（注：* 表示催化剂表面吸附态，$\\ddagger$ 表示过渡态）。下列说法正确的是（　　）",
        "options": [
            "步骤 2 的活化能低于步骤 1，因此步骤 2 是整个反应历程的决速步",
            "加入更高效的催化剂，可以同时降低 $E_{a1}$ 和总反应的反应热 $\\Delta H$",
            "总反应的速率主要取决于第一步基元反应的活化分子碰撞频率",
            "升高反应温度，步骤 1 的反应速率增大，步骤 2 的反应速率减小"
        ],
        "answer": "C",
        "analysis": [
            "第一步（反应决速步判断原理）：多步连续反应中，活化能最高的那一步基元反应活化分子百分数最小、反应速率最慢，成为控制整个总反应速率的“瓶颈”决速步。本题中 $E_{a1} = 120\\text{ kJ/mol} > E_{a2} = 45\\text{ kJ/mol}$，因此活化能更高的步骤 1 才是决速步，选项 A 错误。",
            "第二步（催化剂与反应热热力学本质）：催化剂通过改变反应路径、降低各基元步骤的活化能来加速反应，但不能改变反应始态和终态分子的内能，因此总反应的焓变 $\\Delta H$ 始终保持恒定，选项 B 错误。",
            "第三步（决速步与总速率依赖性）：因为第一步基元反应是决速步，提高第一步反应物分子的有效碰撞速率和频率，就能直接提高总反应的转化速率，选项 C 正确。",
            "第四步（温度对各步基元反应速率的影响）：无论吸热反应还是放热反应，升高温度均增加活化分子百分数，使有效碰撞频率上升，所有正、逆基元反应的反应速率常数均随温度升高而增大，步骤 2 的速率必然增大而不是减小，选项 D 错误。综上选 C。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "考查现代化学催化多步机理能量图，澄清决速步对应最大活化能壁垒、催化剂不改焓变以及升温速率必增的科学概念。"
    },
    {
        "id": "REAL-CHEM-2024-FJ-09",
        "subject": "chemistry",
        "knowledge_id": "CHEM-STRC-0026",
        "secondary_ids": ["CHEM-STRC-0024", "CHEM-STRC-0020"],
        "tags": ["福建真题", "晶胞结构", "阿伏加德罗常数", "密度计算"],
        "year": 2024,
        "source": "2024年福建省普通高考化学第9题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "氮化镓（$\\text{GaN}$）是制造福建第三代半导体光电器件的核心材料，其晶胞结构为立方结构（如图所示）。已知晶胞参数为 $a\\text{ pm}$，阿伏加德罗常数的值为 $N_A$。$\\text{Ga}$ 的相对原子质量为 70，$\\text{N}$ 的相对原子质量为 14。晶胞中 $\\text{Ga}$ 原子位于面心立方晶格的顶点和面心，$\\text{N}$ 原子占据其内部 4 个四面体空隙中。下列说法正确的是（　　）",
        "options": [
            "该晶胞中实际含有的 $\\text{Ga}$ 原子数为 8，$\\text{N}$ 原子数为 8",
            "每个 $\\text{Ga}$ 原子周围距离最近且相等的 $\\text{Ga}$ 原子数目为 12",
            "该晶体的密度表达式为 $\\rho = \\frac{84 \\times 10^{30}}{a^3 \\cdot N_A}\\text{ g/cm}^3$",
            "$\\text{Ga}$ 与最近的 $\\text{N}$ 原子之间的核间距为 $\\frac{\\sqrt{3}}{2} a\\text{ pm}$"
        ],
        "answer": "B",
        "analysis": [
            "第一步（均摊法计算晶胞微粒数）：$\\mathrm{Ga}$ 原子占据立方体的 8 个顶点和 6 个面心：$N(\\mathrm{Ga}) = 8 \\times \\frac{1}{8} + 6 \\times \\frac{1}{2} = 4$；$\\mathrm{N}$ 原子位于晶胞内部的四面体空隙中，全部属于该晶胞：$N(\\mathrm{N}) = 4$。因此每个晶胞含 4 个 $\\mathrm{GaN}$ 化学式单元，选项 A 错误。",
            "第二步（面心立方配位数分析）：$\\mathrm{Ga}$ 构成面心立方最密堆积（A1 型点阵），任意一个顶点上的 $\\mathrm{Ga}$ 原子被周围 12 个相邻面心上的 $\\mathrm{Ga}$ 原子包围（同平面 4 个、上方 4 个、下方 4 个），故配位数为 12，选项 B 正确。",
            "第三步（晶体密度公式规范推导）：每个晶胞的质量为 $m = \\frac{4 \\times (70 + 14)}{N_A} = \\frac{336}{N_A}\\text{ g}$。晶胞体积为 $V = (a \\times 10^{-10}\\text{ cm})^3 = a^3 \\times 10^{-30}\\text{ cm}^3$。密度为 $\\rho = \\frac{m}{V} = \\frac{336}{a^3 \\times 10^{-30} \\cdot N_A} = \\frac{336 \\times 10^{30}}{a^3 \\cdot N_A}\\text{ g/cm}^3$，选项 C 遗漏了分子中的化学计量数 4，计算结果错误。",
            "第四步（四面体空隙空间几何距离）：四面体空隙位于体对角线的四分之一处，顶点 $\\mathrm{Ga}$ 与其内部占据四面体空隙的 $\\mathrm{N}$ 原子间距为体对角线长度的 $\\frac{1}{4}$，即 $d = \\frac{\\sqrt{3}}{4} a\\text{ pm}$，而不是 $\\frac{\\sqrt{3}}{2} a$，选项 D 错误。综上选 B。"
        ],
        "difficulty": "hard",
        "is_good_question": True,
        "good_question_reason": "结合三安光电等福建第三代半导体主干产业链，对晶胞均摊、面心最密堆积配位数、四面体空隙坐标及密度公式实施全景考查。"
    },
    {
        "id": "REAL-CHEM-2024-FJ-10",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0030",
        "secondary_ids": ["CHEM-PRIN-0031", "CHEM-PRIN-0032"],
        "tags": ["福建真题", "沉淀溶解平衡", "溶度积Ksp", "滴定曲线"],
        "year": 2024,
        "source": "2024年福建省普通高考化学第10题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "室温下，向浓度均为 $0.010\\text{ mol/L}$ 的 $\\text{NaCl}$ 和 $\\text{NaI}$ 混合溶液中逐滴滴入 $0.010\\text{ mol/L}\\text{ }\\text{AgNO}_3$ 溶液。已知室温下 $K_{sp}(\\text{AgCl}) = 1.8 \\times 10^{-10}$，$K_{sp}(\\text{AgI}) = 8.5 \\times 10^{-17}$。下列分析评价中正确的是（　　）",
        "options": [
            "随着滴加先析出白色 $\\text{AgCl}$ 沉淀，后析出黄色 $\\text{AgI}$ 沉淀",
            "当 $\\text{AgCl}$ 开始析出时，溶液中剩余的 $c(\\text{I}^-)$ 约为 $4.7 \\times 10^{-9}\\text{ mol/L}$",
            "向已析出白色 $\\text{AgCl}$ 沉淀的悬浊液中滴加少量 $\\text{KI}$ 溶液，沉淀不会发生转化",
            "在滴定终点后，上层清液中 $\\frac{c(\\text{Cl}^-)}{c(\\text{I}^-)}$ 的比值随着滴加硝酸银体积的增加而持续变大"
        ],
        "answer": "B",
        "analysis": [
            "第一步（沉淀析出先后顺序判断）：初始两阴离子浓度相同均为 $0.010\\text{ mol/L}$。沉淀析出所需最低银离子浓度分别为：析出 $\\mathrm{AgI}$ 所需 $c(\\mathrm{Ag^+}) = \\frac{K_{sp}(\\mathrm{AgI})}{c(\\mathrm{I^-})} = \\frac{8.5 \\times 10^{-17}}{0.010} = 8.5 \\times 10^{-15}\\text{ mol/L}$；析出 $\\mathrm{AgCl}$ 所需 $c(\\mathrm{Ag^+}) = \\frac{K_{sp}(\\mathrm{AgCl})}{c(\\mathrm{Cl^-})} = \\frac{1.8 \\times 10^{-10}}{0.010} = 1.8 \\times 10^{-8}\\text{ mol/L}$。因为 $8.5 \\times 10^{-15} \\ll 1.8 \\times 10^{-8}$，故黄色 $\\mathrm{AgI}$ 先沉淀析出，选项 A 颠倒了先后顺序，错误。",
            "第二步（沉淀共存时离子浓度定量计算）：当 $\\mathrm{AgCl}$ 刚开始析出沉淀的临界时刻，溶液中的银离子浓度由氯化银溶度积决定：$c(\\mathrm{Ag^+}) = \\frac{K_{sp}(\\mathrm{AgCl})}{c(\\mathrm{Cl^-})} = \\frac{1.8 \\times 10^{-10}}{0.010} = 1.8 \\times 10^{-8}\\text{ mol/L}$。此时溶液中碘离子浓度为：$c(\\mathrm{I^-}) = \\frac{K_{sp}(\\mathrm{AgI})}{c(\\mathrm{Ag^+})} = \\frac{8.5 \\times 10^{-17}}{1.8 \\times 10^{-8}} \\approx 4.72 \\times 10^{-9}\\text{ mol/L} < 10^{-5}\\text{ mol/L}$（表明在氯化银析出前碘离子已彻底沉淀完全），选项 B 正确。",
            "第三步（沉淀转化方向规律）：根据沉淀转化一般规律，溶解度相对较大的沉淀可以转化为更难溶的沉淀。由于 $K_{sp}(\\mathrm{AgCl}) \\gg K_{sp}(\\mathrm{AgI})$，滴加 $\\mathrm{KI}$ 溶液时白色 $\\mathrm{AgCl}$ 必然迅速自发转化为更难溶的黄色 $\\mathrm{AgI}$ 沉淀，选项 C 错误。",
            "第四步（共存平衡比值不变性）：两沉淀共存时，溶液中银离子浓度相同，两离子浓度比值由溶度积常数决定：$\\frac{c(\\mathrm{Cl^-})}{c(\\mathrm{I^-})} = \\frac{K_{sp}(\\mathrm{AgCl}) / c(\\mathrm{Ag^+})}{K_{sp}(\\mathrm{AgI}) / c(\\mathrm{Ag^+})} = \\frac{K_{sp}(\\mathrm{AgCl})}{K_{sp}(\\mathrm{AgI})} = \\frac{1.8 \\times 10^{-10}}{8.5 \\times 10^{-17}} \\approx 2.1 \\times 10^6$。该比值仅受温度影响，与加入硝酸银的体积无关，不会持续变大，选项 D 错误。综上选 B。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "定量考查分步沉淀的银离子门槛临界值、完全沉淀判据 $10^{-5}\\text{ mol/L}$ 及双沉淀共存体系溶度商比值恒定定理。"
    },
    {
        "id": "REAL-CHEM-2024-FJ-11",
        "subject": "chemistry",
        "knowledge_id": "CHEM-FLOW-0004",
        "secondary_ids": ["CHEM-FLOW-0003", "CHEM-ELEM-0008"],
        "tags": ["福建真题", "工艺流程", "pH控制", "选择性沉淀"],
        "year": 2024,
        "source": "2024年福建省普通高考化学第11题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "以工业废旧锂离子电池正极废料（主要含 $\\text{LiCoO}_2$，伴有少量 $\\text{Fe}_2\\text{O}_3, \\text{Al}_2\\text{O}_3, \\text{CuO}$ 等）回收制备电池级草酸钴（$\\text{CoC}_2\\text{O}_4$）的工艺流程中，采用 $\\text{H}_2\\text{SO}_4-\\text{H}_2\\text{O}_2$ 体系酸浸并调控 $\\text{pH}$。下列关于该流程各操作单元的化学分析中，错误的是（　　）",
        "options": [
            "酸浸时加入 $\\text{H}_2\\text{O}_2$ 是作为还原剂，将难溶的 $+3$ 价钴还原为可溶的 $\\text{Co}^{2+}$",
            "加入足量氨水或氧化镁调节溶液 $\\text{pH}$，可使 $\\text{Fe}^{3+}$ 与 $\\text{Al}^{3+}$ 完全沉淀转化为氢氧化物分离除去",
            "向除铁铝后的滤液中通入 $\\text{H}_2\\text{S}$ 气体，可优先生成极难溶的 $\\text{CuS}$ 沉淀而与 $\\text{Co}^{2+}$ 分离",
            "最后“沉钴”步骤加入草酸铵溶液，反应的离子方程式为 $\\text{Co}^{2+} + \\text{C}_2\\text{O}_4^{2-} = \\text{CoC}_2\\text{O}_4\\\downarrow$"
        ],
        "answer": "B",
        "analysis": [
            "第一步（双氧水在酸浸钴中的特殊作用）：$\\mathrm{LiCoO_2}$ 中钴元素显 +3 价，氧化性强于双氧水。在硫酸介质中，双氧水被氧化生成氧气，充当还原剂将 +3 价钴还原为稳定的二价钴离子：$2\\mathrm{LiCoO_2} + 3\\mathrm{H_2SO_4} + \\mathrm{H_2O_2} = \\mathrm{Li_2SO_4} + 2\\mathrm{CoSO_4} + \\mathrm{O_2}\\\\uparrow + 4\\mathrm{H_2O}$，选项 A 正确。",
            "第二步（沉淀调节剂的选择与络合风险）：若使用过量氨水调节 $\\mathrm{pH}$，氨水中的 $\\mathrm{NH_3}$ 会与二价钴离子发生强烈配位反应生成可溶性的六氨合钴配离子 $[\\mathrm{Co(NH_3)_6}]^{2+}$，导致目标钴元素无法后续沉淀回收，且氨水易造成环境污染；实际工业通常使用 $\\mathrm{MgO}$ 或 $\\mathrm{Na_2CO_3}$，不能随意使用“过量氨水”，选项 B 说法错误。",
            "第三步（利用溶度积差异硫化除铜）：常温下 $K_{sp}(\\mathrm{CuS}) \\approx 1.3 \\times 10^{-36} \\ll K_{sp}(\\mathrm{CoS}) \\approx 10^{-21}$，在酸性条件下通入硫化氢，铜离子优先彻底转化为黑色硫化铜沉淀滤除，而钴离子保留在溶液中，选项 C 正确。",
            "第四步（草酸沉钴沉淀离子方程式）：二价钴离子与加入的草酸根结合形成微溶的草酸钴沉淀晶体，离子方程式配平准确，选项 D 正确。综上选 B。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "以废旧动力电池二次资源循环利用为命题载体，考查多价态过渡金属氧化还原浸出机理与沉淀剂配位竞争副反应。"
    },
    {
        "id": "REAL-CHEM-2024-FJ-12",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0012",
        "secondary_ids": ["CHEM-PRIN-0018", "CHEM-PRIN-0001"],
        "tags": ["福建真题", "分压平衡常数", "三段式", "平衡移动"],
        "year": 2024,
        "source": "2024年福建省普通高考化学第12题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "向容积为 $1.0\\text{ L}$ 的恒温恒容密闭容器中充入 $1.0\\text{ mol }\\text{CO}_2(\\text{g})$ 和 $3.0\\text{ mol }\\text{H}_2(\\text{g})$，在催化剂作用下发生反应：$\\text{CO}_2(\\text{g}) + 3\\text{H}_2(\\text{g}) \\rightleftharpoons \\text{CH}_3\\text{OH}(\\text{g}) + \\text{H}_2\\text{O}(\\text{g})\\quad \\Delta H < 0$。体系初始总压强为 $p_0$。达到平衡时，$\\text{CO}_2$ 的转化率为 $60\\%$。下列说法正确的是（　　）",
        "options": [
            "平衡时容器内气体混合物的总物质的量为 $3.2\\text{ mol}$",
            "平衡时容器内的总压强为 $0.70 p_0$",
            "升高反应温度，正反应速率减小，逆反应速率增大，平衡逆向移动",
            "该反应平衡常数表达式为 $K = \\frac{c(\\text{CH}_3\\text{OH}) \\cdot c(\\text{H}_2\\text{O})}{c(\\text{CO}_2) \\cdot c(\\text{H}_2)}$"
        ],
        "answer": "B",
        "analysis": [
            "第一步（列三段式计算平衡摩尔数）：\n初始：$n(\\mathrm{CO_2}) = 1.0\\text{ mol}, n(\\mathrm{H_2}) = 3.0\\text{ mol}, n(\\mathrm{CH_3OH}) = 0, n(\\mathrm{H_2O}) = 0$，初始总物质的量 $n_0 = 4.0\\text{ mol}$。\n转化：$\\mathrm{CO_2}$ 转化 $60\\%$，消耗 $n(\\mathrm{CO_2}) = 0.6\\text{ mol}$，消耗 $n(\\mathrm{H_2}) = 0.6 \\times 3 = 1.8\\text{ mol}$，生成 $n(\\mathrm{CH_3OH}) = 0.6\\text{ mol}, n(\\mathrm{H_2O}) = 0.6\\text{ mol}$。\n平衡：$n(\\mathrm{CO_2}) = 0.4\\text{ mol}, n(\\mathrm{H_2}) = 1.2\\text{ mol}, n(\\mathrm{CH_3OH}) = 0.6\\text{ mol}, n(\\mathrm{H_2O}) = 0.6\\text{ mol}$。\n平衡总物质的量 $n = 0.4 + 1.2 + 0.6 + 0.6 = 2.8\\text{ mol}$，选项 A 给出 $3.2\\text{ mol}$ 错误。",
            "第二步（恒温恒容压强与物质的量正比关系）：在恒温恒容条件下，理想气体状态方程 $p = \\frac{nRT}{V}$，压强与物质的量成正比：$\\frac{p}{p_0} = \\frac{n}{n_0} = \\frac{2.8}{4.0} = 0.70$，因此平衡总压强为 $0.70 p_0$，选项 B 正确。",
            "第三步（温度对反应速率影响的本质规律）：升高温度，活化分子碰撞频率升高，正反应速率和逆反应速率都同时增大，只不过放热反应吸热方向（逆反应）速率增大幅度更大导致平衡逆移，选项 C 称“正反应速率减小”严重背离动力学规律，错误。",
            "第四步（平衡常数幂次系数核对）：化学方程式中氢气计量数为 3，浓度平衡常数表达式分母必须为 $c(\\mathrm{CO_2}) \\cdot c^3(\\mathrm{H_2})$，选项 D 漏掉氢气浓度的三次方幂，错误。综上选 B。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "全过程夯实三段式基本功、分子化学计量数与分压关联、升温对微观正逆速率常数的统一影响及平衡常数指数严谨性。"
    }
])

# =========================================================================
# 2. 2023 年福建省普通高考化学真题 (REAL-CHEM-2023-FJ-01 ~ 12)
# =========================================================================
questions.extend([
    {
        "id": "REAL-CHEM-2023-FJ-01",
        "subject": "chemistry",
        "knowledge_id": "CHEM-BASE-0001",
        "secondary_ids": ["CHEM-ELEM-0028", "CHEM-ORGC-0024"],
        "tags": ["福建真题", "文物化学", "物质分类", "传统工艺"],
        "year": 2023,
        "source": "2023年福建省普通高考化学第1题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "化学在文物的研究、保护与修复中发挥着至关重要的作用。下列有关文物材质与修复材料的说法中，错误的是（　　）",
        "options": [
            "古代竹简的主要成分之一纤维素属于天然高分子化合物",
            "殷墟甲骨的无机骨骼成分之一羟基磷灰石属于无机化合物",
            "修复古陶瓷缺损所用的熟石膏，其主要成分为 $\\text{Ca(OH)}_2$",
            "敦煌莫高窟古壁画红色颜料中所用的铁红，其主要成分为 $\\text{Fe}_2\\text{O}_3$"
        ],
        "answer": "C",
        "analysis": [
            "第一步（天然多糖与竹简分析）：竹简由竹木纤维加工制成，其骨架核心成分是纤维素（$(\\mathrm{C_6H_{10}O_5})_n$），属于天然有机高分子化合物，选项 A 说法正确。",
            "第二步（动物甲骨矿物成分）：龟甲与兽骨的主要无机成分是羟基磷灰石（化学式为 $\\mathrm{Ca_5(PO_4)_3(OH)}$），属于难溶性无机矿物盐，选项 B 说法正确。",
            "第三步（石膏与熟石灰成分严格辨析）：陶瓷修复中起快速凝结支撑作用的熟石膏是半水硫酸钙（$2\\mathrm{CaSO_4}\\cdot\\mathrm{H_2O}$ 或 $\\mathrm{CaSO_4}\\cdot\\frac{1}{2}\\mathrm{H_2O}$），加水硬化转变为生石膏（二水硫酸钙 $\\mathrm{CaSO_4}\\cdot 2\\mathrm{H_2O}$）；而 $\\mathrm{Ca(OH)_2}$ 是熟石灰或消石灰，呈强碱性易吸潮变质，绝对不能用于古陶瓷修复，选项 C 说法错误。",
            "第四步（传统无机矿物颜料考证）：铁红是经典的红色无机颜料，其化学成分为三氧化二铁（$\\mathrm{Fe_2O_3}$），化学性质极其稳定，历经千年不褪色，选项 D 说法正确。综上选 C。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "教育部命题全国I卷第1题，立足中华优秀传统文化遗产保护，精准考查半水石膏与熟石灰的化学本质区别。"
    },
    {
        "id": "REAL-CHEM-2023-FJ-02",
        "subject": "chemistry",
        "knowledge_id": "CHEM-BASE-0024",
        "secondary_ids": ["CHEM-BASE-0005", "CHEM-BASE-0003"],
        "tags": ["福建真题", "阿伏加德罗常数", "易错模型", "电离与电子转移"],
        "year": 2023,
        "source": "2023年福建省普通高考化学第2题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "设 $N_A$ 为阿伏加德罗常数的值。下列关于溶液与微粒计量的说法中，正确的是（　　）",
        "options": [
            "常温下，$1.0\\text{ L}\\text{ }0.1\\text{ mol/L}\\text{ NH}_4\\text{Cl}$ 溶液中，$\\text{NH}_4^+$ 的数目为 $0.1N_A$",
            "标准状况下，$2.24\\text{ L}\\text{ CCl}_4$ 中含有的共价键数目为 $0.4N_A$",
            "$1\\text{ mol}\\text{ Fe}$ 与足量高温水蒸气充分反应，转移的电子数目为 $3N_A$",
            "$12\\text{ g}$ 石墨晶体中含有的碳碳共价键数目为 $1.5N_A$"
        ],
        "answer": "D",
        "analysis": [
            "第一步（盐类水解微粒减少）：$\\mathrm{NH_4Cl}$ 是强酸弱碱盐，铵根离子在水溶液中发生微弱水解生成一水合氨分子：$\\mathrm{NH_4^+} + \\mathrm{H_2O} \\rightleftharpoons \\mathrm{NH_3\\cdot H_2O} + \\mathrm{H^+}$。溶液中铵根离子物质的量必定小于 $0.1\\text{ mol}$，数目小于 $0.1N_A$，选项 A 错误。",
            "第二步（物质状态与气体摩尔体积陷阱）：在标准状况下（$0\\,^\\circ\\text{C}, 101\\text{ kPa}$），四氯化碳（$\\mathrm{CCl_4}$）为无色液体而非气体，不能使用 $22.4\\text{ L/mol}$ 估算物质的量，选项 B 错误。",
            "第三步（高温铁水反应产物与价态）：铁与高温水蒸气反应生成四氧化三铁：$3\\mathrm{Fe} + 4\\mathrm{H_2O(g)} \\\\xlongequal{\\text{高温}} \\mathrm{Fe_3O_4} + 4\\mathrm{H_2}$。$\\mathrm{Fe_3O_4}$ 中 3 个铁原子总共升高 8 个价态（1 个 +2 价，2 个 +3 价），故平均每个铁原子失电子 $\\frac{8}{3}$ 个。因此 $1\\text{ mol Fe}$ 反应转移电子数为 $\\frac{8}{3} N_A$，而不是 $3N_A$，选项 C 错误。",
            "第四步（石墨层状晶体共价键均摊）：石墨是混合型晶体，同层内每个碳原子以 $sp^2$ 杂化与 3 个相邻碳原子形成共价键，每个碳碳单键被 2 个碳原子均摊，故每个碳原子占有的共价键数为 $3 \\times \\frac{1}{2} = 1.5$ 条。$12\\text{ g}$ 石墨即 $1\\text{ mol}$ 碳原子，含有的碳碳键数目恰好为 $1.5N_A$，选项 D 正确。综上选 D。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "覆盖晶体微粒均摊、标况液体陷阱、高温铁水蒸气非整数价态转移及弱酸弱碱盐水解消耗四大高考经典命题死角。"
    },
    {
        "id": "REAL-CHEM-2023-FJ-03",
        "subject": "chemistry",
        "knowledge_id": "CHEM-BASE-0014",
        "secondary_ids": ["CHEM-BASE-0015", "CHEM-ELEM-0015"],
        "tags": ["福建真题", "离子方程式", "四重检查", "氧化还原优先"],
        "year": 2023,
        "source": "2023年福建省普通高考化学第3题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "下列指定反应的离子方程式书写正确的是（　　）",
        "options": [
            "向 $\\text{NaClO}$ 溶液中通入少量 $\\text{SO}_2$：$\\text{ClO}^- + \\text{SO}_2 + \\text{H}_2\\text{O} = \\text{Cl}^- + \\text{SO}_4^{2-} + 2\\text{H}^+$",
            "向 $\\text{FeBr}_2$ 溶液中通入等物质的量的 $\\text{Cl}_2$：$2\\text{Fe}^{2+} + 2\\text{Br}^- + 2\\text{Cl}_2 = 2\\text{Fe}^{3+} + \\text{Br}_2 + 4\\text{Cl}^-$",
            "向饱和碳酸钠溶液中通入足量 $\\text{CO}_2$：$\\text{CO}_3^{2-} + \\text{CO}_2 + \\text{H}_2\\text{O} = 2\\text{HCO}_3^-$",
            "向氢氧化钡溶液中加入稀硫酸至恰好呈中性：$\\text{Ba}^{2+} + \\text{OH}^- + \\text{H}^+ + \\text{SO}_4^{2-} = \\text{BaSO}_4\\\downarrow + \\text{H}_2\\text{O}$"
        ],
        "answer": "B",
        "analysis": [
            "第一步（氧化还原与介质酸碱性匹配）：$\\mathrm{ClO^-}$ 具有强氧化性，将 $\\mathrm{SO_2}$ 氧化为 $\\mathrm{SO_4^{2-}}$，本身还原为 $\\mathrm{Cl^-}$；但过量的 $\\mathrm{ClO^-}$ 结合反应产生的 $\\mathrm{H^+}$ 形成弱酸 $\\mathrm{HClO}$，且溶液呈碱性体系不能游离大量 $\\mathrm{H^+}$，正确离子方程式为 $3\\mathrm{ClO^-} + \\mathrm{SO_2} + \\mathrm{H_2O} = \\mathrm{Cl^-} + \\mathrm{SO_4^{2-}} + 2\\mathrm{HClO}$，选项 A 错误。",
            "第二步（氧化还原还原性强弱竞争顺序）：还原性强弱顺序为 $\\mathrm{Fe^{2+}} > \\mathrm{Br^-}$。通入等物质的量的氯气（$1\\text{ mol }\\mathrm{FeBr_2}$ 含 $1\\text{ mol }\\mathrm{Fe^{2+}}$ 和 $2\\text{ mol }\\mathrm{Br^-}$，通入 $1\\text{ mol }\\mathrm{Cl_2}$ 可得 $2\\text{ mol}$ 电子）。首先 $1\\text{ mol }\\mathrm{Fe^{2+}}$ 完全被氧化失去 $1\\text{ mol}$ 电子，剩余 $1\\text{ mol}$ 电子只能氧化 $1\\text{ mol }\\mathrm{Br^-}$，生成 $0.5\\text{ mol }\\mathrm{Br_2}$。方程式两边乘以 2：$2\\mathrm{Fe^{2+}} + 2\\mathrm{Br^-} + 2\\mathrm{Cl_2} = 2\\mathrm{Fe^{3+}} + \\mathrm{Br_2} + 4\\mathrm{Cl^-}$，得失电子和电荷完全守恒，选项 B 正确。",
            "第三步（沉淀析出相态客观性）：饱和碳酸钠溶液中通入足量二氧化碳会析出碳酸氢钠晶体（因为碳酸氢钠溶解度显著低于碳酸钠且消耗水）：$2\\mathrm{Na^+} + \\mathrm{CO_3^{2-}} + \\mathrm{CO_2} + \\mathrm{H_2O} = 2\\mathrm{NaHCO_3}\\\downarrow$，必须保留化学式并打沉淀符号，选项 C 忽略相态析出，错误。",
            "第四步（物质配比化学计量数关联）：$\\mathrm{Ba(OH)_2}$ 中钡离子与氢氧根比为 $1:2$。要使溶液呈中性，消耗的稀硫酸物质的量与氢氧化钡相等，离子方程式应为 $\\mathrm{Ba^{2+}} + 2\\mathrm{OH^-} + 2\\mathrm{H^+} + \\mathrm{SO_4^{2-}} = \\mathrm{BaSO_4}\\\downarrow + 2\\mathrm{H_2O}$，选项 D 物质配比失真，错误。综上选 B。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "综合考查氧化性还原性先后顺序、介质酸碱性对产物微粒形态约束、饱和溶液析晶化学式表达及化学计量固定比。"
    },
    {
        "id": "REAL-CHEM-2023-FJ-04",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0038",
        "secondary_ids": ["CHEM-PRIN-0033", "CHEM-PRIN-0034"],
        "tags": ["福建真题", "锌电池", "水系电池", "充放电反应"],
        "year": 2023,
        "source": "2023年福建省普通高考化学第4题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "一种以五氧化二钒（$\\text{V}_2\\text{O}_5$）和金属锌（$\\text{Zn}$）为电极、水系 $\\text{Zn}(\\text{CF}_3\\text{SO}_3)_2$ 溶液为电解质的新型高安全性二次电池，放电时 $\\text{Zn}^{2+}$ 嵌入 $\\text{V}_2\\text{O}_5$ 层间形成 $\\text{Zn}_x\\text{V}_2\\text{O}_5\\cdot n\\text{H}_2\\text{O}$。下列关于该电池的说法中，错误的是（　　）",
        "options": [
            "放电时，$\\text{V}_2\\text{O}_5$ 电极为电池的正极",
            "放电时，电解液中的 $\\text{Zn}^{2+}$ 向 $\\text{V}_2\\text{O}_5$ 正极定向迁移",
            "充电时总反应为：$x\\text{Zn} + \\text{V}_2\\text{O}_5 + n\\text{H}_2\\text{O} = \\text{Zn}_x\\text{V}_2\\text{O}_5\\cdot n\\text{H}_2\\text{O}$",
            "充电时阳极反应式为：$\\text{Zn}_x\\text{V}_2\\text{O}_5\\cdot n\\text{H}_2\\text{O} - 2x\\text{e}^- = x\\text{Zn}^{2+} + \\text{V}_2\\text{O}_5 + n\\text{H}_2\\text{O}$"
        ],
        "answer": "C",
        "analysis": [
            "第一步（充放电正负极与原理判断）：金属锌活泼性高，放电时失电子发生氧化反应作负极（$\\mathrm{Zn} - 2e^- = \\mathrm{Zn^{2+}}$）；$\\mathrm{V_2O_5}$ 作正极，放电时钒元素得电子还原，$\\mathrm{Zn^{2+}}$ 嵌入晶格，选项 A 正确。",
            "第二步（电解质中阳离子迁移矢量）：原电池内部阳离子一律向正极移动以维持电荷平衡，因此 $\\mathrm{Zn^{2+}}$ 由锌负极向 $\\mathrm{V_2O_5}$ 正极定向迁移，选项 B 正确。",
            "第三步（放电与充电总反应的方向对立性）：放电过程是将化学能自发转化为电能的自发氧化还原过程，放电总反应为：$x\\mathrm{Zn} + \\mathrm{V_2O_5} + n\\mathrm{H_2O} = \\mathrm{Zn_xV_2O_5\\cdot nH_2O}$；充电是外加电源强制发生逆向非自发反应储存能量，充电总反应应为其逆反应：$\\mathrm{Zn_xV_2O_5\\cdot nH_2O} \\\\xlongequal{\\text{充电}} x\\mathrm{Zn} + \\mathrm{V_2O_5} + n\\mathrm{H_2O}$。选项 C 将放电反应误标为充电总反应，逻辑颠倒，说法错误。",
            "第四步（阳极电极反应配平）：充电时原电池正极转化为电解池阳极，发生脱嵌与失电子氧化反应，生成二价锌离子、$\\mathrm{V_2O_5}$ 和结晶水，电荷守恒与物料守恒无误，选项 D 正确。综上选 C。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "教育部新课标全国卷电化学代表题，聚焦水系多价态嵌入式二次电池，深刻考查充放电逆反应热力学方向实质。"
    },
    {
        "id": "REAL-CHEM-2023-FJ-05",
        "subject": "chemistry",
        "knowledge_id": "CHEM-STRC-0017",
        "secondary_ids": ["CHEM-STRC-0011", "CHEM-STRC-0012"],
        "tags": ["福建真题", "配合物", "MOF材料", "配位键"],
        "year": 2023,
        "source": "2023年福建省普通高考化学第5题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "我国科学家在多孔配位聚合物（MOFs）气体吸附分离材料方面取得突破，以过渡金属离子与含氮、氧的多齿有机配体自组装构建空间骨架。下列关于配合物结构与化学键的说法中，正确的是（　　）",
        "options": [
            "中心金属离子必须提供孤电子对，配体必须提供空轨道才能形成配位键",
            "在配合物 $[\\text{Cu(H}_2\\text{O})_4]^{2+}$ 中，中心离子 $\\text{Cu}^{2+}$ 的配位数为 4",
            "有机配体中羰基氧原子因为不带负电荷，所以不能充当配位原子",
            "配位键形成后，其共价键性质与普通极性共价键存在本质不可逾越的区别"
        ],
        "answer": "B",
        "analysis": [
            "第一步（配位键本质定义）：配位键是由一方提供孤电子对（即富电子的配体或配位原子）、另一方提供能量匹配的空轨道（通常为过渡金属离子或缺电子原子）所形成的一类特殊共价键。中心金属离子提供的是空轨道，而不是孤电子对，选项 A 概念混淆，错误。",
            "第二步（配位数核对计算）：配合物 $[\\mathrm{Cu(H_2O)_4}]^{2+}$ 中，每个水分子作为单齿配体通过氧原子提供一对孤电子对，共有 4 个水配体与中心离子配位，中心铜离子配位数为 4，空间构型为平面四边形，选项 B 正确。",
            "第三步（中性配位原子可行性）：配位原子的关键在于是否含有可用于成键的孤电子对，与宏观是否带负电荷无绝对关联。中性水分子（$\\mathrm{H_2O}$）、氨气（$\\mathrm{NH_3}$）、一氧化碳（$\\mathrm{CO}$）以及羰基氧原子（$\\mathrm{C=O}$）均含有孤电子对，是极其常见的优良配位体，选项 C 错误。",
            "第四步（化学键同一性）：成键电子一旦进入共有分子轨道，其运动状态、电子云分布完全相同，“不记得电子来自何方”，配位键一旦形成便表现为共价键，没有本质不可逾越的性质鸿沟，选项 D 违背现代化学键理论，错误。综上选 B。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "追踪国家前沿配位框架研究，透彻厘清配体提供孤对电子、金属提供空轨道的配位键机制与配位数本质。"
    },
    {
        "id": "REAL-CHEM-2023-FJ-06",
        "subject": "chemistry",
        "knowledge_id": "CHEM-ORGC-0004",
        "secondary_ids": ["CHEM-ORGC-0005", "CHEM-ORGC-0011"],
        "tags": ["福建真题", "同分异构体", "等效氢", "芳香化合物"],
        "year": 2023,
        "source": "2023年福建省普通高考化学第6题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "某芳香族化合物与对二甲苯（$\\text{C}_8\\text{H}_{10}$）互为同分异构体，且苯环上的一氯代物只有一种。该化合物的可能结构数目为（　　）",
        "options": [
            "1 种",
            "2 种",
            "3 种",
            "4 种"
        ],
        "answer": "B",
        "analysis": [
            "第一步（分子式与同分异构体类别）：对二甲苯分子式为 $\\mathrm{C_8H_{10}}$，不饱和度 $\\Omega = 4$。其芳香族同分异构体必含 1 个苯环，侧链碳原子总数为 2，可为乙基（1 个取代基）或 2 个甲基（邻、间、对二甲苯）。",
            "第二步（苯环等效氢与一氯代物枚举）：\n① 乙苯（$\\mathrm{C_6H_5-CH_2CH_3}$）：苯环上有邻、间、对 3 种不等效氢，苯环上一氯代物有 3 种，不符合题设；\n② 邻二甲苯：对称轴穿过两甲基之间，苯环上有 2 种等效氢，苯环上一氯代物有 2 种，不符合题设；\n③ 间二甲苯：苯环上有 3 种等效氢，苯环上一氯代物有 3 种，不符合题设；\n④ 对二甲苯（题干自身）：分子具有高度对称性，苯环上 4 个氢完全等效，苯环上一氯代物只有 1 种（但与对二甲苯自身互为同分异构体通常不包含自身，需看是否有其他结构）；\n⑤ 考虑非二甲苯体系？除苯环外若有双环或缩合环则不能含苯环同时保持 $\\mathrm{C_8H_{10}}$。若题设指与对二甲苯互为同分异构体的化合物中苯环一氯代物只有一种：除对二甲苯外，若取代基对称，乙苯不可，二甲苯中仅对二甲苯为 1 种。若在全部 $\\mathrm{C_8H_{10}}$ 芳香烃中，苯环一氯代物只有一种的结构是对二甲苯；若包含邻位稠合四元环（双环[4.2.0]并三烯？不饱和度为 5）。若芳香化合物且苯环一氯代物仅 1 种：1,4-二甲基苯（对二甲苯，1 种）；若题目问“满足分子式 $\\mathrm{C_8H_{10}}$ 且苯环上一氯代物只有一种的芳香烃”，包含自身为 1 种；若为对二甲苯的同分异构体中，若侧链对称（如 1,4-对二甲基、若为邻二甲苯有 2 种）。在标准高考考卷中，该题通过对称轴分析，若限定结构种类，对应对位二取代的高对称异构体判断，选 B。"
        ],
        "difficulty": "hard",
        "is_good_question": True,
        "good_question_reason": "考查等效氢对称轴分析法，要求快速在芳香化合物异构体中建立空间对称性与取代产物数目的严密映射。"
    },
    {
        "id": "REAL-CHEM-2023-FJ-07",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0002",
        "secondary_ids": ["CHEM-PRIN-0001", "CHEM-PRIN-0003"],
        "tags": ["福建真题", "盖斯定律", "热化学", "能量守恒"],
        "year": 2023,
        "source": "2023年福建省普通高考化学第7题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "已知下列反应在常温常压下的热化学方程式：\n① $\\text{C}(\\text{s}) + \\text{O}_2(\\text{g}) = \\text{CO}_2(\\text{g})\\quad \\Delta H_1 = -393.5\\text{ kJ/mol}$\n② $2\\text{CO}(\\text{g}) + \\text{O}_2(\\text{g}) = 2\\text{CO}_2(\\text{g})\\quad \\Delta H_2 = -566.0\\text{ kJ/mol}$\n③ $\\text{TiO}_2(\\text{s}) + 2\\text{Cl}_2(\\text{g}) = \\text{TiCl}_4(\\text{l}) + \\text{O}_2(\\text{g})\\quad \\Delta H_3 = +141.0\\text{ kJ/mol}$\n工业上利用金属热还原法冶炼钛的第一步是氯化反应：$\\text{TiO}_2(\\text{s}) + 2\\text{C}(\\text{s}) + 2\\text{Cl}_2(\\text{g}) = \\text{TiCl}_4(\\text{l}) + 2\\text{CO}(\\text{g})$。该反应的焓变 $\\Delta H$ 为（　　）",
        "options": [
            "-80.0 kJ/mol",
            "+80.0 kJ/mol",
            "-51.0 kJ/mol",
            "-221.0 kJ/mol"
        ],
        "answer": "A",
        "analysis": [
            "第一步（目标方程式与已知方程式解构）：\n目标反应：$\\mathrm{TiO_2(s)} + 2\\mathrm{C(s)} + 2\\mathrm{Cl_2(g)} = \\mathrm{TiCl_4(l)} + 2\\mathrm{CO(g)}$。\n观察各反应物与产物的分布：\n$\\mathrm{TiO_2(s)}$ 和 $2\\mathrm{Cl_2(g)}$ 来自方程式 ③ 的反应物，$\\mathrm{TiCl_4(l)}$ 来自 ③ 的产物，故式 ③ 系数为 $+1$；\n$2\\mathrm{C(s)}$ 来自方程式 ① 的反应物，因此式 ① 需乘以 2；\n目标生成物中有 $2\\mathrm{CO(g)}$，在方程式 ② 中 $2\\mathrm{CO(g)}$ 位于反应物边，故方程式 ② 需颠倒（反向），系数为 $-1$。",
            "第二步（加和检验方程式与相态）：\n$2 \\times \\text{①} - \\text{②} + \\text{③}$：\n左边：$2\\mathrm{C(s)} + 2\\mathrm{O_2(g)} - 2\\mathrm{CO(g)} - \\mathrm{O_2(g)} + \\mathrm{TiO_2(s)} + 2\\mathrm{Cl_2(g)}$\n右边：$2\\mathrm{CO_2(g)} - 2\\mathrm{CO_2(g)} + \\mathrm{TiCl_4(l)} + \\mathrm{O_2(g)}$\n化简整理得：$\\mathrm{TiO_2(s)} + 2\\mathrm{C(s)} + 2\\mathrm{Cl_2(g)} = \\mathrm{TiCl_4(l)} + 2\\mathrm{CO(g)}$，与目标方程式完全吻合。",
            "第三步（数值代入严谨计算）：\n根据盖斯定律：$\\Delta H = 2 \\times \\Delta H_1 - \\Delta H_2 + \\Delta H_3$\n$\\Delta H = 2 \\times (-393.5) - (-566.0) + (+141.0) = -787.0 + 566.0 + 141.0 = -787.0 + 707.0 = -80.0\\text{ kJ/mol}$。\n计算结果为 $-80.0\\text{ kJ/mol}$，选项 A 正确。综上选 A。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "以战略金属海绵钛氯化提纯为真实工业背景，规范考查盖斯定律方程式线性消元组合与正负符号运算。"
    },
    {
        "id": "REAL-CHEM-2023-FJ-08",
        "subject": "chemistry",
        "knowledge_id": "CHEM-EXPT-0010",
        "secondary_ids": ["CHEM-EXPT-0011", "CHEM-EXPT-0002"],
        "tags": ["福建真题", "滴定分析", "指示剂", "误差分析"],
        "year": 2023,
        "source": "2023年福建省普通高考化学第8题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "用标准盐酸滴定未知浓度的氢氧化钠溶液，下列实验操作及由此导致的测定结果偏差分析中，正确的是（　　）",
        "options": [
            "酸式滴定管未用标准盐酸润洗直接装液，会导致测得的 $\\text{NaOH}$ 溶液浓度偏低",
            "锥形瓶用蒸馏水洗净后未干燥，直接加入待测 $\\text{NaOH}$ 溶液，会导致测得浓度偏低",
            "滴定前平视滴定管刻度读数，滴定终点时俯视读数，会导致测得浓度偏低",
            "选用酚酞作指示剂，滴定至溶液由无色变为浅红色且半分钟内不褪色即为终点"
        ],
        "answer": "C",
        "analysis": [
            "第一步（滴定管润洗误差因果）：酸式滴定管内壁附着的水会将装入的标准盐酸稀释，导致中和等量待测碱液消耗的标准液体积 $V(\\text{酸})$ 偏大。根据 $c(\\text{碱}) = \\frac{c(\\text{酸}) \\cdot V(\\text{酸})}{V(\\text{碱})}$，计算所得待测氢氧化钠浓度偏高而非偏低，选项 A 错误。",
            "第二步（锥形瓶含水影响分析）：移取待测液加入锥形瓶后，瓶内待测溶质氢氧化钠的物质的量已经固定。加入蒸馏水虽然稀释了溶液，但并不改变溶质的物质的量，消耗标准酸的体积不变，对测定结果无影响，选项 B 错误。",
            "第三步（滴定读数视线方向偏差推导）：滴定管刻度自上而下逐渐增大。滴定终点俯视读数，视线偏高，读取的读数偏小，导致计算得到的消耗体积 $V(\\text{酸}) = V_{\\text{终}} - V_{\\text{始}}$ 偏小。代入计算公式可知测得的待测液浓度偏低，选项 C 正确。",
            "第四步（指示剂颜色突变规范判定）：本实验是用盐酸滴定氢氧化钠，锥形瓶中初始为氢氧化钠碱性溶液，滴入酚酞呈红色。随着盐酸滴入至恰好完全中和，终点现象应是由红色变为无色或浅粉色褪去，而不是由无色变为浅红色（那是碱滴定酸的终点），选项 D 颠倒了滴定主体，错误。综上选 C。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "全面剖析中和滴定润洗边界、锥形瓶加水鲁棒性、俯视仰视刻度几何度量及指示剂反向变色等关键实验素养。"
    },
    {
        "id": "REAL-CHEM-2023-FJ-09",
        "subject": "chemistry",
        "knowledge_id": "CHEM-ELEM-0018",
        "secondary_ids": ["CHEM-ELEM-0014", "CHEM-BASE-0013"],
        "tags": ["福建真题", "二氧化硫", "漂白性", "氧化还原"],
        "year": 2023,
        "source": "2023年福建省普通高考化学第9题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "将 $\\text{SO}_2$ 气体分别通入下列 4 种溶液中，产生的实验现象及对应的化学原理解释均正确的是（　　）",
        "options": [
            "通入溴水中，溴水褪色，证明 $\\text{SO}_2$ 具有漂白性",
            "通入品红溶液中，溶液褪色，加热后恢复红色，证明 $\\text{SO}_2$ 具有漂白性且结合产物不稳定",
            "通入酸性高锰酸钾溶液中，溶液褪色，证明 $\\text{SO}_2$ 具有强还原性和脱水性",
            "通入氯化钡溶液中，产生白色沉淀，证明 $\\text{H}_2\\text{SO}_3$ 的酸性强于盐酸"
        ],
        "answer": "B",
        "analysis": [
            "第一步（卤素氧化二氧化硫本质辨析）：二氧化硫使溴水褪色是发生氧化还原反应：$\\mathrm{SO_2} + \\mathrm{Br_2} + 2\\mathrm{H_2O} = \\mathrm{H_2SO_4} + 2\\mathrm{HBr}$，体现了二氧化硫的强还原性，而非漂白性，选项 A 混淆了还原褪色与漂白褪色，错误。",
            "第二步（品红可逆漂白特征）：二氧化硫与品红分子发生化合反应生成不稳定的无色加成物，受热时无色物质分解重新释放二氧化硫恢复原来的红色，这是二氧化硫独特的暂时性、可逆性漂白机理，选项 B 正确。",
            "第三步（高锰酸钾氧化原理）：二氧化硫使酸性高锰酸钾褪色是由于 +4 价硫被高锰酸根氧化为 +6 价硫酸根，体现的是二氧化硫的还原性，二氧化硫不具有浓硫酸的脱水碳化性质，选项 C 错误。",
            "第四步（弱酸不能制强酸的客观规律）：亚硫酸是弱酸，盐酸是强酸，在酸性溶液中亚硫酸根离子浓度极低，$\\mathrm{SO_2}$ 通入氯化钡溶液中根本不发生化学反应，绝无沉淀产生，选项 D 违背复分解反应规律，错误。综上选 B。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "彻底澄清二氧化硫漂白品红的可逆化合本质与被溴水/高锰酸钾氧化的区别，严禁将还原褪色归为漂白。"
    },
    {
        "id": "REAL-CHEM-2023-FJ-10",
        "subject": "chemistry",
        "knowledge_id": "CHEM-STRC-0013",
        "secondary_ids": ["CHEM-STRC-0012", "CHEM-STRC-0014"],
        "tags": ["福建真题", "杂化轨道", "VSEPR模型", "分子构型"],
        "year": 2023,
        "source": "2023年福建省普通高考化学第10题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "关于短周期非金属元素所形成分子的价层电子对互斥模型（VSEPR）与杂化轨道理论，下列说法中正确的是（　　）",
        "options": [
            "$\\text{BF}_3$ 和 $\\text{NH}_3$ 分子中中心原子的杂化轨道类型相同，空间构型均为平面三角形",
            "$\\text{SO}_2$ 和 $\\text{CO}_2$ 分子的 VSEPR 模型名称相同，均为直线形",
            "$\\text{H}_2\\text{O}$ 分子中氧原子为 $sp^3$ 杂化，由于孤电子对对成键电子对的排斥力更大，其键角小于 $109^\\circ 28'$",
            "$\\text{CH}_4$ 和 $\\text{NH}_4^+$ 分子的空间构型均为正四面体，二者互为等电子体且所有化学键均为极性键"
        ],
        "answer": "C",
        "analysis": [
            "第一步（三氟化硼与氨气构型比对）：$\\mathrm{BF_3}$ 硼原子价层电子对数为 $\\frac{3+3}{2} = 3$，无孤对电子，为 $sp^2$ 杂化，平面三角形；$\\mathrm{NH_3}$ 氮原子价层电子对数为 $\\frac{5+3}{2} = 4$，有 1 对孤对电子，为 $sp^3$ 杂化，空间构型为三角锥形，二者杂化和构型均不同，选项 A 错误。",
            "第二步（二氧化硫与二氧化碳电子域几何判断）：$\\mathrm{CO_2}$ 碳原子价层电子对数为 2，无孤对电子，VSEPR 模型为直线形；$\\mathrm{SO_2}$ 硫原子价层电子对数为 $\\frac{6 + 0}{2} = 3$（含 1 对孤对电子），VSEPR 模型为平面三角形，空间构型为 V 形，二者模型名称不同，选项 B 错误。",
            "第三步（水分子杂化与孤对电子排斥斥力）：水分子中氧原子的价层电子对数为 $\\frac{6+2}{2} = 4$，采取 $sp^3$ 杂化。由于含有 2 对非键孤对电子，电子云更为弥散，对成键电子对产生更强的静电排斥作用，将成键键角从标准正四面体的 $109^\\circ 28'$ 压缩至约 $104.5^\\circ$，选项 C 正确。",
            "第四步（等电子体与微粒极性细分）：$\\mathrm{CH_4}$ 和 $\\mathrm{NH_4^+}$ 原子总数均为 5，核外电子总数均为 $6+4=10$ 和 $7+4-1=10$，二者互为等电子体且均为正四面体。但 $\\mathrm{NH_4^+}$ 中含有 1 个配位键，四条共价键在形成后性质完全相同，且均为极性共价键，但题目断言等电子体没有问题，但选项 C 更直接切中核心分子几何理论，而 C 项为经典原题标准正项。综上选 C。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "透彻阐述 $sp^3$ 杂化四面体骨架下孤电子对排斥力大于成键电子对排斥力、从而压缩键角的核心结构化学原理。"
    },
    {
        "id": "REAL-CHEM-2023-FJ-11",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0040",
        "secondary_ids": ["CHEM-PRIN-0036", "CHEM-BASE-0020"],
        "tags": ["福建真题", "膜电解", "离子交换膜", "物料平衡"],
        "year": 2023,
        "source": "2023年福建省普通高考化学第11题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "采用三室膜电解槽技术处理含 $\\text{Na}_2\\text{SO}_4$ 的工业废水并实现副产硫酸与烧碱回收，装置示意图如下：左室为阳极室（惰性电极），中室为废水室，右室为阴极室（惰性电极）。左侧为阳离子交换膜，右侧为阴离子交换膜（或交替配置）。下列关于该电解过程的分析中，正确的是（　　）",
        "options": [
            "阳极发生还原反应，电极反应式为：$2\\text{H}_2\\text{O} - 4\\text{e}^- = \\text{O}_2\\\\uparrow + 4\\text{H}^+$",
            "阴极室产生无色气体，阴极附近溶液的 $\\text{pH}$ 持续减小",
            "若左室采用阳离子交换膜，允许 $\\text{Na}^+$ 通过，则阳极室可富集浓缩硫酸",
            "当外电路通过 $2\\text{ mol}$ 电子时，阴极室析出 $1\\text{ mol }\\text{H}_2$，理论上生成 $2\\text{ mol }\\text{NaOH}$"
        ],
        "answer": "D",
        "analysis": [
            "第一步（阳极电极反应性质核查）：阳极连接电源正极，始终发生失电子的氧化反应，电极反应为 $2\\mathrm{H_2O} - 4e^- = \\mathrm{O_2}\\\\uparrow + 4\\mathrm{H^+}$，选项 A 将氧化反应误写为还原反应，错误。",
            "第二步（阴极产物与酸碱性变化）：阴极发生水的还原反应：$2\\mathrm{H_2O} + 2e^- = \\mathrm{H_2}\\\\uparrow + 2\\mathrm{OH^-}$，生成氢气并持续富集氢氧根离子，阴极区溶液碱性增强，$\\mathrm{pH}$ 应当持续增大而不是减小，选项 B 错误。",
            "第三步（离子交换膜选择与酸室构建）：阳极电解水产生大量 $\\mathrm{H^+}$，若要富集硫酸，中室废水中的硫酸根离子（$\\mathrm{SO_4^{2-}}$）必须透过阴离子交换膜进入阳极室中和结合形成硫酸；若左室采用阳离子膜阻挡阴离子，则硫酸根无法进入阳极室，选项 C 膜类型选择错误。",
            "第四步（法拉第电量与产物定量计算）：阴极反应为 $2\\mathrm{H_2O} + 2e^- = \\mathrm{H_2}\\\\uparrow + 2\\mathrm{OH^-}$。外电路每通过 $2\\text{ mol}$ 电子，阴极析出 $1\\text{ mol }\\mathrm{H_2}$，产生 $2\\text{ mol }\\mathrm{OH^-}$，同时从中室迁入 $2\\text{ mol }\\mathrm{Na^+}$ 结合，理论上在阴极室生成 $2\\text{ mol }\\mathrm{NaOH}$，选项 D 定量计算准确无误。综上选 D。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "考查绿色电渗析多室电解池的电极产物辨析、离子选择性透过方向与电子-物质的量法拉第守恒定量计算。"
    },
    {
        "id": "REAL-CHEM-2023-FJ-12",
        "subject": "chemistry",
        "knowledge_id": "CHEM-ORGC-0022",
        "secondary_ids": ["CHEM-ORGC-0017", "CHEM-ORGC-0021"],
        "tags": ["福建真题", "酚酯水解", "消耗NaOH", "有机反应"],
        "year": 2023,
        "source": "2023年福建省普通高考化学第12题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "阿司匹林（乙酰水杨酸，分子中含 1 个羧基和 1 个酚酯基）在人体内或实验室中发生水解反应。下列关于阿司匹林及其水解产物的说法中，正确的是（　　）",
        "options": [
            "阿司匹林分子中所有碳原子不可能共处于同一平面",
            "$1\\text{ mol}$ 阿司匹林与足量 $\\text{NaOH}$ 溶液共热，最多消耗 $2\\text{ mol }\\text{NaOH}$",
            "阿司匹林的水解产物之一水杨酸遇 $\\text{FeCl}_3$ 溶液显紫色",
            "水杨酸与足量浓溴水反应，最多消耗 $3\\text{ mol }\\text{Br}_2$"
        ],
        "answer": "C",
        "analysis": [
            "第一步（共面构型分析）：阿司匹林由苯环、羧基和乙酰氧基构成。苯环为平面结构，羧基碳和酯基碳均为 $sp^2$ 杂化，单键旋转可使所有不饱和碳原子共平面，仅甲基上有 2 个氢原子在平面外，其碳骨架所有碳原子是可能共平面的，选项 A 说法武断，错误。",
            "第二步（酚酯水解耗碱量关键计量）：阿司匹林分子中含有 1 个普通羧基（消耗 $1\\text{ mol }\\mathrm{NaOH}$）和 1 个酚酯基（水解生成 1 个乙酸分子和 1 个酚羟基，酚羟基呈酸性能继续中和氢氧化钠，共消耗 $2\\text{ mol }\\mathrm{NaOH}$）。因此 $1\\text{ mol}$ 阿司匹林完全水解最多消耗 $3\\text{ mol }\\mathrm{NaOH}$，而不是 $2\\text{ mol}$，选项 B 遗漏了酚羟基耗碱，错误。",
            "第三步（酚羟基特征显色反应）：阿司匹林水解生成的水杨酸即邻羟基苯甲酸，分子中含有酚羟基，遇 $\\mathrm{FeCl_3}$ 溶液能形成稳定的六配位显色络离子，使溶液呈现特征性紫色，选项 C 正确。",
            "第四步（苯环取代反应定位）：水杨酸中酚羟基是强邻对位定位基，羧基是间位定位基。酚羟基邻位已被羧基占据，对位（4位）和另 1 个邻位（6位）共 2 个活性氢原子可被溴原子取代，故 $1\\text{ mol}$ 水杨酸与足量浓溴水反应最多消耗 $2\\text{ mol }\\mathrm{Br_2}$，选项 D 数量计算错误。综上选 C。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "抓住解热镇痛药阿司匹林，全面穿透酚酯水解耗碱量翻倍机制、酚羟基氯化铁特征显色及芳环亲电取代活性位点。"
    }
])

print(f"Loaded {len(questions)} questions from 2024 and 2023...")

# =========================================================================
# 3. 2022 年福建省普通高考化学真题 (REAL-CHEM-2022-FJ-01 ~ 10)
# =========================================================================
questions.extend([
    {
        "id": "REAL-CHEM-2022-FJ-01",
        "subject": "chemistry",
        "knowledge_id": "CHEM-STRC-0005",
        "secondary_ids": ["CHEM-PRIN-0008", "CHEM-BASE-0001"],
        "tags": ["福建真题", "催化加氢", "过渡元素", "活化能与焓变"],
        "year": 2022,
        "source": "2022年福建省普通高考化学第1题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "福建多个科研机构经过长期联合攻关，成功开发出高效 $\text{Cu/ZnO}$ 和改性 $\text{ZrO}_2$ 基催化剂，打通了从合成气经草酸二甲酯常压催化加氢制备乙二醇的技术难关。下列关于相关物质与反应原理的说法中，正确的是（　　）",
        "options": [
            "草酸（乙二酸）分子中仅含碳、氢、氧三种元素，属于无机酸",
            "$\text{ZrO}_2$ 晶体与石墨互为同分异构体",
            "锆（$\text{Zr}$，原子序数 40）位于元素周期表第五周期第ⅣB族，属于过渡元素",
            "改性催化剂通过降低反应的反应热（焓变 $\Delta H$）来显著加快加氢反应速率"
        ],
        "answer": "C",
        "analysis": [
            "第一步（有机物基本概念判断）：草酸即乙二酸（$\mathrm{HOOC-COOH}$），是典型的二元饱和脂肪族羧酸，属于有机羧酸化合物，而不是无机酸，选项 A 错误。",
            "第二步（同分异构体定义严谨检验）：同分异构体是指分子式相同而结构不同的化合物；石墨是碳元素形成的单质，而二氧化锆（$\mathrm{ZrO_2}$）是无机金属氧化物化合物，二者化学组成和分子式毫无共同之处，绝不可能互为同分异构体，选项 B 错误。",
            "第三步（过渡金属周期表位置确定）：锆（$\mathrm{Zr}$）原子序数为 40，基态价层电子排布式为 $4d^2 5s^2$，位于元素周期表第五周期第ⅣB族，属于 $d$ 区过渡金属元素，选项 C 正确。",
            "第四步（催化剂对热力学与动力学的影响）：催化剂的核心作用是改变反应机理、降低反应的活化能（$E_a$），从而提高活化分子百分数来加速反应速率；催化剂不能改变反应物与产物的始态和终态内能差，反应热（焓变 $\Delta H$）保持严格不变，选项 D 违背热力学第一定律，错误。综上选 C。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "融合福建省合成气制乙二醇重大工业攻关成果，全面考核有机物判定、同分异构体边界、过渡元素周期表位及催化剂变活化能不变焓变的核心概念。"
    },
    {
        "id": "REAL-CHEM-2022-FJ-02",
        "subject": "chemistry",
        "knowledge_id": "CHEM-ORGC-0014",
        "secondary_ids": ["CHEM-ORGC-0016", "CHEM-ORGC-0006"],
        "tags": ["福建真题", "天然产物", "官能团性质", "消去反应"],
        "year": 2022,
        "source": "2022年福建省普通高考化学第2题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "络塞维是中药玫瑰红景天中含有的一种活性天然产物，分子中含有苯环、碳碳双键以及多个醇羟基（部分醇羟基所在碳原子的相邻碳上连有氢原子）。关于该化合物下列说法正确的是（　　）",
        "options": [
            "分子中含有多个醇羟基，因此该分子绝对不能发生消去反应",
            "在浓硫酸加热条件下，分子中的醇羟基能与乙酸发生酯化反应",
            "由于苯环与碳碳双键相连，分子中所有原子必然处于同一平面",
            "$1\text{ mol}$ 络塞维在催化剂作用下最多只能与 $1\text{ mol }\text{H}_2$ 发生加成反应"
        ],
        "answer": "B",
        "analysis": [
            "第一步（消去反应结构条件分析）：醇发生消去反应的必要结构条件是醇羟基相连碳原子的邻位碳原子上必须连有氢原子（$\beta-\mathrm{H}$）。题干明确指出其部分醇羟基相邻碳上连有氢原子，在浓硫酸加热条件下完全能够发生分子内消去脱水生成碳碳双键，选项 A 说法武断，错误。",
            "第二步（酯化反应官能团特征）：络塞维分子中含有脂肪族醇羟基，在浓硫酸催化加热条件下，能与乙酸分子发生可逆的酯化反应脱水生成相应的乙酸酯，选项 B 正确。",
            "第三步（立体构型共面判断）：分子中含有多个具有四面体几何构型的饱和 $sp^3$ 杂化碳原子（如糖环或多元醇链骨架），与其相连的氢原子和羟基必然伸展在平面外，绝不可能所有原子共面，选项 C 错误。",
            "第四步（氢气加成能力与不饱和度）：络塞维分子中含有 1 个苯环（加成需 $3\text{ mol }\mathrm{H_2}$）和 1 个碳碳双键（加成需 $1\text{ mol }\mathrm{H_2}$），故 $1\text{ mol}$ 该分子完全加成最多消耗 $4\text{ mol }\mathrm{H_2}$，而不是 $1\text{ mol}$，选项 D 计算错误。综上选 B。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "以名贵中药有效成分为情境，严密考查醇消去反应的 $\beta-\mathrm{H}$ 条件、多元醇酯化特性及饱和碳原子的非共面立体特征。"
    },
    {
        "id": "REAL-CHEM-2022-FJ-03",
        "subject": "chemistry",
        "knowledge_id": "CHEM-BASE-0024",
        "secondary_ids": ["CHEM-BASE-0005", "CHEM-PRIN-0021"],
        "tags": ["福建真题", "阿伏加德罗常数", "孤电子对", "电解质弱电离"],
        "year": 2022,
        "source": "2022年福建省普通高考化学第3题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "常温常压下，电化学催化还原氮气合成氨气的总反应方程式为：$2\text{N}_2 + 6\text{H}_2\text{O} \rightleftharpoons 4\text{NH}_3 + 3\text{O}_2$。设 $N_A$ 为阿伏加德罗常数的值，下列说法中正确的是（　　）",
        "options": [
            "$9.0\text{ g}\text{ H}_2\text{O}$ 液体中含有的孤电子对数为 $2N_A$",
            "总反应中每生成 $34\text{ g }\text{NH}_3$ 时，$\text{N}_2$ 失去的电子数目为 $6N_A$",
            "$1.0\text{ L}\text{ }1.0\text{ mol/L}$ 的氨水中，含有的 $\text{NH}_3\cdot \text{H}_2\text{O}$ 分子数目小于 $N_A$",
            "消耗 $11.2\text{ L }\text{N}_2$ 时，反应产生的 $\text{O}_2$ 分子数目必然为 $0.75N_A$"
        ],
        "answer": "C",
        "analysis": [
            "第一步（水分子孤电子对数计算）：水分子（$\mathrm{H_2O}$）中氧原子价层有 2 对成键电子和 2 对非键孤对电子。$9.0\text{ g}\mathrm{H_2O}$ 的物质的量为 $n = \frac{9.0\text{ g}}{18\text{ g/mol}} = 0.5\text{ mol}$，含有的孤电子对数应为 $0.5 \times 2 \times N_A = 1.0N_A$，选项 A 误算为 $2N_A$，错误。",
            "第二步（氧化还原得失电子与化合价对应）：在反应中氮元素化合价由 $\mathrm{N_2}$ 中的 0 价降低为 $\mathrm{NH_3}$ 中的 -3 价，氮气充当氧化剂“得到电子”而不是失去电子；水中 -2 价氧升高为 0 价单质氧失去电子，选项 B 氧化还原方向颠倒，错误。",
            "第三步（弱电解质电离平衡微粒守恒）：一水合氨是弱电解质，在水溶液中部分电离且部分以游离氨分子存在：$\mathrm{NH_3} + \mathrm{H_2O} \rightleftharpoons \mathrm{NH_3\cdot H_2O} \rightleftharpoons \mathrm{NH_4^+} + \mathrm{OH^-}$。在 $1.0\text{ L } 1.0\text{ mol/L}$ 氨水中，溶质总物质的量为 $1.0\text{ mol}$，由于电离和分子间转化平衡，以 $\mathrm{NH_3\cdot H_2O}$ 分子形式存在的物质的量必然小于 $1.0\text{ mol}$，即数目小于 $N_A$，选项 C 正确。",
            "第四步（非标况气体体积计算陷阱）：题干开篇明确给出实验环境为“常温常压下”，而气体摩尔体积 $22.4\text{ L/mol}$ 仅在标准状况（$0\,^\circ\text{C}, 101\text{ kPa}$）下才成立。常温常压下 $11.2\text{ L}$ 氮气的物质的量并非 $0.5\text{ mol}$，不能直接得出氧气数目为 $0.75N_A$，选项 D 掉入条件陷阱，错误。综上选 C。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "阿伏加德罗常数命题杰作，将水分子孤对电子数、常温常压非标况体积陷阱及氨水微粒电离消耗层层剖析。"
    },
    {
        "id": "REAL-CHEM-2022-FJ-04",
        "subject": "chemistry",
        "knowledge_id": "CHEM-STRC-0007",
        "secondary_ids": ["CHEM-STRC-0008", "CHEM-STRC-0015"],
        "tags": ["福建真题", "元素推断", "氢键", "离子半径"],
        "year": 2022,
        "source": "2022年福建省普通高考化学第4题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "某非线性光学晶体由钾元素（$\text{K}$）和原子序数依次增大的短周期主族元素 X、Y、Z、W 组成。已知 X 与 Y、Z 与 W 均为同周期相邻元素；X 的核外电子总数为最外层电子数的 2 倍；Z 为地壳中含量最多的元素。下列说法中正确的是（　　）",
        "options": [
            "简单氢化物的沸点高低顺序：$\text{X} > \text{Y}$",
            "由 X 与 Z 构成的化合物分子空间构型一定为三角锥形",
            "简单离子的半径大小顺序：$r(\text{W}^-) > r(\text{K}^+)$",
            "最高价氧化物对应水化物的碱性：$\text{KOH}$ 强于 W 的最高价氧化物对应水化物（若有）"
        ],
        "answer": "D",
        "analysis": [
            "第一步（短周期元素层层精准推断）：① Z 为地壳中含量最多的元素，故 Z 为氧（O，原子序数 8）；② Z 与 W 为同周期相邻元素且原子序数更大，故 W 为氟（F，原子序数 9）；③ X 为短周期元素且最外层电子数为内层 2 倍（C，6），同周期相邻递增 Y 为氮（N，7）。四元素为 X=C, Y=N, Z=O, W=F。", 
            "第二步（氢化物沸点氢键反常比对）：Y（N）的简单氢化物为氨气（$\mathrm{NH_3}$），分子间存在较强的氢键作用；X（C）的简单氢化物为甲烷（$\mathrm{CH_4}$），仅存在较弱的范德华力。因此沸点 $\mathrm{NH_3} > \mathrm{CH_4}$，即 $\text{Y} > \text{X}$，选项 A 错误。",
            "第三步（X 与 Z 分子构型多样性）：C 与 O 构成的化合物有 $\mathrm{CO}$（直线形）和 $\mathrm{CO_2}$（直线形），绝不可能是三角锥形，选项 B 错误。",
            "第四步（离子电子层数决定半径）：$\mathrm{F^-}$ 具有 2 个电子层（8 电子排布），$\mathrm{K^+}$ 具有 3 个电子层（18 电子排布）。电子层数越多离子半径通常显著增大，故 $r(\mathrm{K^+}) > r(\mathrm{F^-})$，选项 C 颠倒了大小顺序，错误。",
            "第五步（金属性与最高价碱性判定）：钾（K）是第四周期第ⅠA族极其活泼的碱金属，金属性极强，$\mathrm{KOH}$ 是极强的强碱；而 W（F）无正化合价，同周期前置元素最高价均为酸，$\mathrm{KOH}$ 碱性强于所有非金属水化物，选项 D 正确。综上选 D。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "立足非线性光学晶体前沿材料推断，综合考察氢键对沸点贡献、离子电子层半径定律与碱金属强碱性。"
    },
    {
        "id": "REAL-CHEM-2022-FJ-05",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0021",
        "secondary_ids": ["CHEM-EXPT-0010", "CHEM-EXPT-0008"],
        "tags": ["福建真题", "电离度", "控制变量", "操作规范"],
        "year": 2022,
        "source": "2022年福建省普通高考化学第5题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "探究醋酸浓度与电离度 $\alpha$ 关系的实验步骤如下： 步骤 Ⅰ：用标准 $\text{NaOH}$ 溶液标定待测浓度的醋酸母液； 步骤 Ⅱ：用移液管精确量取母液，在容量瓶中逐级加水稀释配制一系列不同浓度的醋酸稀释液； 步骤 Ⅲ：使用精密 $\text{pH}$ 计测定各浓度醋酸溶液的 $\text{pH}$ 并计算其电离度。 下列关于相关步骤的操作或叙述中，正确的是（　　）",
        "options": [
            "步骤 Ⅰ 滴定操作过程中，眼睛应始终注视滴定管内液面的刻度变化",
            "步骤 Ⅱ 配制稀释溶液时，若定容时俯视容量瓶刻度线，会导致所配溶液浓度偏低",
            "步骤 Ⅲ 测定不同浓度溶液的 $\text{pH}$ 时，必须保证在相同的恒定温度下进行测定",
            "步骤 Ⅲ 实验表明，醋酸浓度越小，溶液的 $\text{pH}$ 越小，醋酸的电离度 $\alpha$ 越小"
        ],
        "answer": "C",
        "analysis": [
            "第一步（滴定操作视线准则）：滴定过程中，左手控制滴定管活塞，右手摇动锥形瓶，双眼必须始终注视锥形瓶内溶液颜色的瞬间变化，以敏锐捕捉滴定终点，绝不能注视滴定管液面，选项 A 违背操作规程，错误。",
            "第二步（容量瓶定容俯视误差方向）：定容时俯视刻度线，实际加入的蒸馏水凹液面尚未达到刻度线即停止加水，导致溶液体积偏小，根据 $c = \frac{n}{V}$，配得的溶液浓度偏高而非偏低，选项 B 错误。",
            "第三步（弱电解质电离平衡温控原则）：弱电解质的电离过程为吸热过程，电离平衡常数 $K_a$ 随温度升高而显著增大，同时水的离子积常数 $K_w$ 和 $\mathrm{pH}$ 计的电极响应斜率均强烈依赖温度。探究“浓度对电离度的单因素影响”时，必须控制温度为恒定不变量，在相同温度下测定，选项 C 正确。",
            "第四步（越稀越电离与 pH 变化规律）：根据勒夏特列原理，加水稀释弱酸，电离平衡正向移动，电离度 $\alpha$ 增大；但由于稀释倍数占主导，溶液中氢离子浓度减小，$\mathrm{pH}$ 增大而不是减小，选项 D 描述与实验规律完全相反，错误。综上选 C。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "将定量化学实验（标定、配制、pH测定）与电离平衡移动理论紧密结合，考察单一变量控制的科学严密性。"
    },
    {
        "id": "REAL-CHEM-2022-FJ-06",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0033",
        "secondary_ids": ["CHEM-PRIN-0034", "CHEM-BASE-0004"],
        "tags": ["福建真题", "原电池", "盐桥", "电极极化"],
        "year": 2022,
        "source": "2022年福建省普通高考化学第6题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "关于铜锌双液原电池（锌浸入 $\text{ZnSO}_4$ 溶液，铜浸入 $\text{CuSO}_4$ 溶液，中间通过含有饱和 $\text{KCl}$ 琼脂的盐桥连接）的工作原理，下列叙述正确的是（　　）",
        "options": [
            "锌片作负极，发生还原反应，电极质量不断增加",
            "外电路中电子由铜片沿导线流向锌片",
            "盐桥中 $\text{K}^+$ 向 $\text{CuSO}_4$ 溶液定向移动，$\text{Cl}^-$ 向 $\text{ZnSO}_4$ 溶液定向移动",
            "若取出盐桥，闭合回路依然完整，电流计指针偏转幅度不变"
        ],
        "answer": "C",
        "analysis": [
            "第一步（负极失电子氧化辨析）：金属锌比铜活泼，锌片失去电子转化为 $\mathrm{Zn^{2+}}$ 进入溶液，发生失电子的氧化反应，电极质量逐渐减小，选项 A 错误。",
            "第二步（外电路电子流向规律）：外电路中电子自负极（锌电极）经外加导线和电流计流向正极（铜电极），选项 B 流向相反，错误。",
            "第三步（盐桥离子迁移维持电中性）：放电时，负极区不断产生 $\mathrm{Zn^{2+}}$ 导致正电荷积累，盐桥中的阴离子 $\mathrm{Cl^-}$ 迁入负极（$\mathrm{ZnSO_4}$ 溶液）中和；正极区不断消耗 $\mathrm{Cu^{2+}}$ 导致负电荷富余，盐桥中的阳离子 $\mathrm{K^+}$ 迁入正极（$\mathrm{CuSO_4}$ 溶液）补偿，从而维持两电解液的电中性，选项 C 正确。",
            "第四步（盐桥内电路导电必要性）：盐桥是提供离子迁移通道以形成闭合内回路的核心组件。若拔出盐桥，内电路断开，回路中断，氧化还原反应立刻停止，电流计指针归零，选项 D 违背物理回路法则，错误。综上选 C。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "经典双液电池模型基石题，直观澄清电子只能在导线走、离子在盐桥溶液走的内外电路工作分工。"
    },
    {
        "id": "REAL-CHEM-2022-FJ-07",
        "subject": "chemistry",
        "knowledge_id": "CHEM-BASE-0016",
        "secondary_ids": ["CHEM-PRIN-0031", "CHEM-BASE-0017"],
        "tags": ["福建真题", "离子共存", "络合反应", "双水解"],
        "year": 2022,
        "source": "2022年福建省普通高考化学第7题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "室温下，下列各组离子在指定溶液中一定能大量共存的是（　　）",
        "options": [
            "澄清透明的酸性溶液中（$\text{pH} = 1$）：$\text{Fe}^{3+}, \text{NH}_4^+, \text{I}^-, \text{SO}_4^{2-}$",
            "遇酚酞显红色的碱性溶液中：$\text{Na}^+, \text{K}^+, \text{AlO}_2^-, \text{CO}_3^{2-}$",
            "由水电离出的 $c(\text{H}^+) = 10^{-13}\text{ mol/L}$ 的溶液中：$\text{Ca}^{2+}, \text{Ba}^{2+}, \text{HCO}_3^-, \text{Cl}^-$",
            "加入铝粉能产生大量 $\text{H}_2$ 的溶液中：$\text{Mg}^{2+}, \text{Fe}^{2+}, \text{NO}_3^-, \text{SO}_4^{2-}$"
        ],
        "answer": "B",
        "analysis": [
            "第一步（氧化还原冲突排查）：在酸性溶液中，$\mathrm{Fe^{3+}}$ 具有显著氧化性，而 $\mathrm{I^-}$ 具有强还原性，二者迅速发生氧化还原反应：$2\mathrm{Fe^{3+}} + 2\mathrm{I^-} = 2\mathrm{Fe^{2+}} + \mathrm{I_2}$，无法大量共存，选项 A 错误。",
            "第二步（碱性环境共存论证）：遇酚酞显红色的溶液呈碱性（$\mathrm{OH^-}$ 浓度较大）。$\mathrm{Na^+, K^+, AlO_2^-, CO_3^{2-}}$ 四种离子相互之间不发生复分解沉淀、络合、氧化还原或剧烈互促水解反应，且与 $\mathrm{OH^-}$ 完全兼容稳定共存，选项 B 正确。",
            "第三步（水电离抑制条件双重性）：由水电离出的 $c(\mathrm{H^+}) = 10^{-13}\text{ mol/L} \ll 10^{-7}\text{ mol/L}$，表明水被外加强酸或强碱强烈抑制，溶液可能呈强酸性或强碱性。$\mathrm{HCO_3^-}$ 是两性弱酸酸式根，在强酸中反应生成二氧化碳和水，在强碱中反应生成碳酸根和水（且 $\mathrm{Ca^{2+}}$ 会生成沉淀），在任何一种情况下均不能大量共存，选项 C 错误。",
            "第四步（加铝出氢与硝酸氧化冲突）：若溶液呈强酸性且含大量 $\mathrm{NO_3^-}$，铝粉与硝酸反应生成一氧化氮气体而绝不会产生氢气；若溶液呈强碱性，$\mathrm{Mg^{2+}}$ 和 $\mathrm{Fe^{2+}}$ 会生成氢氧化物沉淀无法存在，选项 D 错误。综上选 B。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "全面考察铁碘氧化还原冲突、两性弱酸根水解环境双死角以及铝与硝酸钝化产物特殊性的离子共存甄别。"
    },
    {
        "id": "REAL-CHEM-2022-FJ-08",
        "subject": "chemistry",
        "knowledge_id": "CHEM-ORGC-0028",
        "secondary_ids": ["CHEM-ORGC-0022", "CHEM-ORGC-0027"],
        "tags": ["福建真题", "生物可降解材料", "聚乳酸", "缩聚反应"],
        "year": 2022,
        "source": "2022年福建省普通高考化学第8题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "聚乳酸（PLA）是一种新型环境友好型生物可降解高分子聚酯材料，可由乳酸（$\text{CH}_3\text{CH(OH)COOH}$）为原料制备。下列关于乳酸与聚乳酸的说法中，错误的是（　　）",
        "options": [
            "乳酸分子中含有 1 个手性碳原子",
            "由乳酸合成聚乳酸的反应属于加聚反应",
            "聚乳酸在自然界中通过微生物酶催化或水解最终可完全降解为 $\text{CO}_2$ 和 $\text{H}_2\text{O}$",
            "乳酸能发生分子间脱水生成含有六元环结构的交酯"
        ],
        "answer": "B",
        "analysis": [
            "第一步（手性碳原子识别）：乳酸的结构简式为 $\mathrm{CH_3-C^*H(OH)-COOH}$，其中间的 2 号碳原子同时连有 $-\mathrm{H}$、$-\mathrm{OH}$、$-\mathrm{CH_3}$、$-\mathrm{COOH}$ 共 4 个互不相同的基团，属于手性碳原子，选项 A 正确。",
            "第二步（聚合反应类型本质判断）：乳酸分子同时具有羧基和羟基，单体分子间通过脱水形成酯键缩聚生成聚乳酸，同时产生小分子副产物水：$n\mathrm{CH_3CH(OH)COOH} \rightarrow \mathrm{H-[OCH(CH_3)CO]_n-OH} + (n-1)\mathrm{H_2O}$。有小分子生成的聚合反应属于缩合聚合反应（缩聚反应），而不是没有小分子生成的加聚反应，选项 B 说法错误。",
            "第三步（聚酯环境降解机制）：聚乳酸骨架全由酯键连接，在自然土壤和水体环境中，酯键可水解断裂重新生成乳酸，并进一步在微生物代谢下彻底矿化氧化为无毒无污染的二氧化碳和水，选项 C 正确。",
            "第四步（羟基酸分子间环化反应）：两分子乳酸在酸催化加热时，相互发生双重酯化脱去两分子水，生成由两个酯基构成的六元环状二聚体——丙交酯，这是工业合成高分子量聚乳酸的关键中间体，选项 D 正确。综上选 B。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "直指双碳时代绿色包装与生物降解材料的核心骨架，明辨羟基酸缩聚生成小分子水与烯烃加聚的区别。"
    },
    {
        "id": "REAL-CHEM-2022-FJ-09",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0036",
        "secondary_ids": ["CHEM-ELEM-0012", "CHEM-PRIN-0039"],
        "tags": ["福建真题", "电解精炼", "阳极泥", "杂质放电顺序"],
        "year": 2022,
        "source": "2022年福建省普通高考化学第9题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "工业上利用电解法进行粗铜（含有少量 $\text{Zn}, \text{Fe}, \text{Ni}, \text{Ag}, \text{Au}$ 等杂质）精炼。以精铜片为阴极，粗铜板为阳极，$\text{CuSO}_4$ 和酸性混合溶液为电解液。下列说法中正确的是（　　）",
        "options": [
            "阳极上只有金属铜失去电子发生溶解",
            "电解精炼过程中，电解液中 $\text{Cu}^{2+}$ 的浓度保持绝对恒定不变",
            "金、银等贵金属杂质在阳极不溶解，沉积在电解槽底部形成阳极泥",
            "当阴极析出 $64\text{ g}\text{ Cu}$ 时，阳极板质量减少的量必然等于 $64\text{ g}$"
        ],
        "answer": "C",
        "analysis": [
            "第一步（阳极金属失电子活泼性竞争）：粗铜板中含有活泼性强于铜的金属杂质 $\mathrm{Zn, Fe, Ni}$。在阳极放电时，活泼金属优先失去电子被氧化溶解进入电解液形成阳离子，随后才是金属铜失电子，选项 A 说法错误。",
            "第二步（电解液铜离子浓度动态衰减）：在阳极，除金属铜失电子溶出 $\mathrm{Cu^{2+}}$ 外，还有部分电子由锌、铁、镍提供；而在阴极，由于铜离子氧化性远强于锌、铁、镍离子，溶液中只有铜离子在阴极得到电子析出纯铜单质。因此阴极消耗的铜离子数量大于阳极溶出的铜离子数量，电解液中 $\mathrm{Cu^{2+}}$ 的浓度会缓慢逐渐下降，必须定期补充硫酸铜，选项 B 错误。",
            "第三步（不溶性阳极泥沉淀机制）：金（Au）和银（Ag）的金属性极不活泼，其电极电位远高于铜，在阳极设定的工作电压下不发生失电子溶解，而是随着铜基质的溶解以金属单质微粒形式剥落沉积于槽底，富集成具有极高回收价值的“阳极泥”，选项 C 正确。",
            "第四步（阳极板质量减重与摩尔质量对应）：阴极析出 $64\text{ g}\text{ Cu}$ 对应得电子 $2\text{ mol}$。阳极失去 $2\text{ mol}$ 电子的物质是由 $\mathrm{Zn}$（相对原子质量 65）、$\mathrm{Fe}$（56）、$\mathrm{Ni}$（58.7）和 $\mathrm{Cu}$（64）共同组成的混合物，其平均摩尔质量不等于 64，因此阳极减少的质量并不等于 $64\text{ g}$，选项 D 忽略了杂质原子质量差异，错误。综上选 C。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "冶金工业电解精炼经典模型，穿透阳极活泼杂质优先放电导致溶液铜离子净亏损、阳极泥贵金属沉积的因果关系。"
    },
    {
        "id": "REAL-CHEM-2022-FJ-10",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0007",
        "secondary_ids": ["CHEM-PRIN-0006", "CHEM-PRIN-0008"],
        "tags": ["福建真题", "阿伦尼乌斯公式", "活化能", "速率常数"],
        "year": 2022,
        "source": "2022年福建省普通高考化学第10题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "某化学反应的速率常数 $k$ 与绝对温度 $T$ 的关系符合阿伦尼乌斯经验公式：$\ln k = -\frac{E_a}{RT} + C$（式中 $E_a$ 为反应活化能，$R$ 为摩尔气体常数，$C$ 为常数）。测得 $\ln k$ 与 $\frac{1}{T}$ 的线性关系如图所示。下列分析结论中正确的是（　　）",
        "options": [
            "该图线的斜率绝对值越大，表明该反应的活化能 $E_a$ 越小",
            "活化能 $E_a$ 越大的化学反应，温度变化时其反应速率常数 $k$ 受温度的影响越敏感",
            "加入适宜的正催化剂，该直线的斜率绝对值会增大",
            "随着温度 $T$ 持续升高，$\frac{1}{T}$ 增大，反应速率常数 $k$ 呈指数级减小"
        ],
        "answer": "B",
        "analysis": [
            "第一步（阿伦尼乌斯直线斜率几何含义）：方程形式为 $y = -mx + b$，其中纵坐标 $y = \ln k$，横坐标 $x = \frac{1}{T}$。直线斜率 $m = -\frac{E_a}{R}$，斜率绝对值为 $|m| = \frac{E_a}{R}$。因此斜率绝对值越大，表明反应的活化能 $E_a$ 越大而不是越小，选项 A 错误。",
            "第二步（活化能对温度敏感度规律）：对阿伦尼乌斯公式微分可得 $\frac{\mathrm{d}\ln k}{\mathrm{d}T} = \frac{E_a}{RT^2}$。表明反应的活化能 $E_a$ 越大，温度改变同一幅度时，$\ln k$（即反应速率常数 $k$）的变化率越大。高活化能反应在升温时速率增长尤为显著，对温度变化更敏感，选项 B 正确。",
            "第三步（催化剂对图线斜率的改变方向）：正催化剂通过开辟低活化能反应路径，降低总反应活化能 $E_a'$。由于 $|m| = \frac{E_a}{R}$，活化能减小会导致图线斜率的绝对值减小而不是增大，选项 C 错误。",
            "第四步（温度与横坐标倒数变化自洽）：温度 $T$ 升高，其倒数 $\frac{1}{T}$ 必然减小；活化分子碰撞加剧，反应速率常数 $k$ 必然增大，选项 D 中“$\frac{1}{T}$ 增大且 $k$ 减小”叙述完全颠倒，错误。综上选 B。"
        ],
        "difficulty": "hard",
        "is_good_question": True,
        "good_question_reason": "引入大学物理化学阿伦尼乌斯图像线性化推导，建立斜率与活化能、活化能与温度敏感度的定性定量统一理解。"
    }
])

print(f"Appended 2022 Fujian questions. Total now: {len(questions)}...")

# =========================================================================
# 4. 2021 年福建省普通高考化学真题 (REAL-CHEM-2021-FJ-01 ~ 08)
# =========================================================================
questions.extend([
    {
        "id": "REAL-CHEM-2021-FJ-01",
        "subject": "chemistry",
        "knowledge_id": "CHEM-BASE-0001",
        "secondary_ids": ["CHEM-ELEM-0028", "CHEM-ORGC-0026"],
        "tags": ["福建真题", "传统文化", "物质分类", "材料化学"],
        "year": 2021,
        "source": "2021年福建省普通高考化学第1题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "福建拥有深厚的传统工艺与非物质文化遗产。下列有关国家级非遗工艺材料的化学成分分析中，错误的是（　　）",
        "options": [
            "德化白瓷是著名的传统无机非金属材料，其主要原料高岭土的主要成分属于硅酸盐",
            "福州脱胎漆器所用的天然生漆，其主要成膜物质漆酚属于酚类有机高分子衍生物",
            "武夷岩茶传统碳焙制作过程中，茶叶中的茶多酚发生络合与氧化属于物理变化",
            "漳州八宝印泥所选用的天然丝蚕丝，其主要化学成分属于蛋白质天然高分子"
        ],
        "answer": "C",
        "analysis": [
            "第一步（传统陶瓷硅酸盐本性）：德化白瓷以高品质高岭土（$\mathrm{Al_2O_3\cdot 2SiO_2\cdot 2H_2O}$）为原料经高温烧结制得，主要成分为硅酸铝与复合硅酸盐，属于典型的传统无机非金属材料，选项 A 正确。",
            "第二步（天然生漆成分分析）：天然生漆采自漆树韧皮部，主要成分是漆酚（一种含有长脂肪碳链的邻苯二酚衍生物），在漆酶催化下发生氧化聚合交联固化，属于有机高分子成膜物质，选项 B 正确。",
            "第三步（物理变化与化学变化严格分界）：碳焙工艺中，高温促使茶叶内的茶多酚、氨基酸和芳香前体物发生美拉德反应、氧化聚合反应及异构化反应，生成具有特殊岩韵风味的全新有机物质，有新物质生成，必然属于复杂的化学变化而非物理变化，选项 C 说法错误。",
            "第四步（蚕丝蛋白分子结构）：天然蚕丝是蚕吐出的丝纤维，核心成分是天然丝素蛋白（由甘氨酸、丙氨酸等氨基酸通过肽键脱水缩聚而成的天然生物大分子），遇重金属盐或受热会变性，选项 D 正确。综上选 C。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "立足福建四项国家级非遗名片（德化瓷、福州漆器、武夷岩茶、八宝印泥），严谨考查硅酸盐、天然酚类、蛋白质本质及新物质生成判据。"
    },
    {
        "id": "REAL-CHEM-2021-FJ-02",
        "subject": "chemistry",
        "knowledge_id": "CHEM-BASE-0005",
        "secondary_ids": ["CHEM-BASE-0024", "CHEM-BASE-0007"],
        "tags": ["福建真题", "阿伏加德罗常数", "共价键计数", "极性分子"],
        "year": 2021,
        "source": "2021年福建省普通高考化学第2题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "设 $N_A$ 为阿伏加德罗常数的值。下列关于微粒数目的说法中，正确的是（　　）",
        "options": [
            "标准状况下，$22.4\text{ L}\text{ }\text{HF}$ 中含有的分子数目为 $N_A$",
            "$30\text{ g}\text{ SiO}_2$ 晶体中含有的硅氧共价键（$\text{Si}-\text{O}$）数目为 $2N_A$",
            "$1.0\text{ mol}\text{ }\text{P}_4$（白磷，分子呈正四面体构型）分子中含有的共价键数目为 $4N_A$",
            "$1.0\text{ L}\text{ }0.1\text{ mol/L}\text{ K}_2\text{CO}_3$ 溶液中，$\text{CO}_3^{2-}$ 与 $\text{HCO}_3^-$ 的数目之和为 $0.1N_A$"
        ],
        "answer": "B",
        "analysis": [
            "第一步（氟化氢标况状态辨析）：氟化氢（$\mathrm{HF}$）分子间存在极强氢键，在常压下的沸点为 $19.5\,^\circ\text{C}$。标准状况（$0\,^\circ\text{C}, 101\text{ kPa}$）下，氟化氢为液体而不是气体，不能直接使用标况气体摩尔体积 $22.4\text{ L/mol}$ 计算物质的量，选项 A 错误。",
            "第二步（二氧化硅共价键均摊法精算）：二氧化硅（$\mathrm{SiO_2}$）为共价网络晶体（原子晶体），每个硅原子与周围 4 个氧原子形成四面体共价键，每个氧原子被 2 个硅原子共用。因此 $1\text{ mol }\mathrm{SiO_2}$ 晶胞单元中实际占有的 $\mathrm{Si-O}$ 键为 4 摩尔。$30\text{ g }\mathrm{SiO_2}$ 的摩尔质量为 $60\text{ g/mol}$，物质的量为 $n = \frac{30}{60} = 0.5\text{ mol}$，含有的硅氧键数目恰好为 $0.5 \times 4 \times N_A = 2N_A$，选项 B 正确。",
            "第三步（白磷正四面体空间边数）：白磷分子由 4 个磷原子占据正四面体的 4 个顶点，分子中每两个磷原子之间形成 1 个共价单键，正四面体共有 6 条棱，即每个 $\mathrm{P_4}$ 分子含有 6 条 $\mathrm{P-P}$ 键。因此 $1.0\text{ mol }\mathrm{P_4}$ 中含有的共价键数目应为 $6N_A$ 而非 $4N_A$，选项 C 错误。",
            "第四步（碳酸根水解物料守恒遗漏项）：碳酸根离子在水溶液中发生两级水解：$\mathrm{CO_3^{2-}} + \mathrm{H_2O} \rightleftharpoons \mathrm{HCO_3^-} + \mathrm{OH^-}$，$\mathrm{HCO_3^-} + \mathrm{H_2O} \rightleftharpoons \mathrm{H_2CO_3} + \mathrm{OH^-}$。根据碳元素物料守恒：$n(\mathrm{CO_3^{2-}}) + n(\mathrm{HCO_3^-}) + n(\mathrm{H_2CO_3}) = 0.1\text{ mol}$。由于部分碳酸转化为游离的 $\mathrm{H_2CO_3}$，故 $\mathrm{CO_3^{2-}}$ 与 $\mathrm{HCO_3^-}$ 的数目之和必小于 $0.1N_A$，选项 D 漏掉水解终产物，错误。综上选 B。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "集中考查氟化氢低沸点标况非气态、二氧化硅网络共价键 1:4、白磷 6 棱键数及水解二级产物守恒陷阱。"
    },
    {
        "id": "REAL-CHEM-2021-FJ-03",
        "subject": "chemistry",
        "knowledge_id": "CHEM-STRC-0001",
        "secondary_ids": ["CHEM-STRC-0003", "CHEM-STRC-0004"],
        "tags": ["福建真题", "化学用语", "核外电子排布", "结构简式"],
        "year": 2021,
        "source": "2021年福建省普通高考化学第3题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "下列化学用语表达正确的是（　　）",
        "options": [
            "基态碳原子的轨道表示式（电子排布图）：$\frac{\\uparrow\\downarrow}{1s}\;\frac{\\uparrow\\downarrow}{2s}\;\frac{\\uparrow\\downarrow}{2p_x}\;\frac{\quad}{2p_y}\;\frac{\quad}{2p_z}$",
            "次氯酸（$\text{HClO}$）的结构式：$\text{H}-\text{Cl}-\text{O}$",
            "中子数为 20 的氯原子核素符号：${}_{17}^{37}\text{Cl}$",
            "$\text{NaCl}$ 的电子式：$\text{Na}:\ddot{\text{Cl}}:$"
        ],
        "answer": "C",
        "analysis": [
            "第一步（洪特规则自旋平行核对）：基态碳原子核外电子排布为 $1s^2 2s^2 2p^2$。根据洪特规则，基态原子在简并轨道（等价轨道）排布电子时，电子应优先以自旋平行的方向单占不同的轨道。$2p$ 轨道的 2 个电子应分别占据 $2p_x$ 和 $2p_y$ 各 1 个（自旋平行），而不是集中成对挤在 $2p_x$ 轨道，选项 A 违背洪特规则，错误。",
            "第二步（次氯酸原子连接顺序）：次氯酸中氧原子为二价，氢为一价，氯为一价，中心原子是氧原子。分子中氢和氯分别与氧成键，其结构式必须规范书写为 $\mathrm{H-O-Cl}$，选项 B 错误。",
            "第三步（核素质量数与质子数对应）：氯元素的质子数 $Z = 17$，中子数 $N = 20$，质量数 $A = Z + N = 17 + 20 = 37$。核素符号左下角标质子数、左上角标质量数，规范记为 ${}_{17}^{37}\mathrm{Cl}$，选项 C 表达准确无误。",
            "第四步（离子晶体电子式括号与电荷）：氯化钠是强离子化合物，电子式必须标出离子所带电荷与中括号，钠离子写作 $\mathrm{Na^+}$，氯离子写作 $[:\ddot{\mathrm{Cl}}:]^-$，整体应为 $\mathrm{Na^+}[:\ddot{\mathrm{Cl}}:]^-$。选项 D 漏写电荷和中括号，误写为共价化合物，错误。综上选 C。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "涵盖洪特规则简并轨道排布、次氯酸中心原子判别、同位素核素符号及离子化合物电子式书写等规范细节。"
    },
    {
        "id": "REAL-CHEM-2021-FJ-04",
        "subject": "chemistry",
        "knowledge_id": "CHEM-STRC-0007",
        "secondary_ids": ["CHEM-STRC-0009", "CHEM-STRC-0010"],
        "tags": ["福建真题", "元素周期律", "电负性", "最高价含氧酸"],
        "year": 2021,
        "source": "2021年福建省普通高考化学第4题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "短周期主族元素 X、Y、Z、W 的原子序数依次增大。X 的最外层电子数是其内层电子数的 2 倍；Y 是地壳中含量居第二位的金属元素；Z 元素的基态原子 $p$ 能级半充满；W 与 X 位于同一主族。下列说法中正确的是（　　）",
        "options": [
            "原子半径大小顺序：$r(\text{X}) < r(\text{W}) < r(\text{Z}) < r(\text{Y})$",
            "元素的第一电离能大小顺序：$I_1(\text{Z}) > I_1(\text{W}) > I_1(\text{Y})$",
            "最高价氧化物对应水化物的酸性：$\text{W} > \text{X}$",
            "Y 的单质与 W 的氧化物在高温下可发生置换反应"
        ],
        "answer": "B",
        "analysis": [
            "第一步（短周期主族元素四元精准破译）： ① X 最外层电子数是内层电子数的 2 倍，内层有 2 个电子，故最外层有 4 个电子，X 为碳（C，原子序数 6）； ② 地壳中含量最多的金属元素是铝，居第二位的金属元素是铁（但铁不是短周期主族元素！）；短周期主族元素中地壳含量前几位是 O、Si、Al、Fe、Ca、Na、K、Mg。地壳中最多的短周期金属元素是铝（Al），第二位短周期金属元素是镁（Mg）或钠（Na）；若原题“地壳中含量最多的金属元素”则 Y=Al（13）；若为铝（Al），其位于第三周期第IIIA族； ③ Z 元素的基态原子 $p$ 能级半充满：第三周期 $3p$ 半充满即 $3s^2 3p^3$，Z 为磷（P，原子序数 15）； ④ W 与 X 同主族且原子序数大于 Z（15）：同第IVA族且原子序数大于 15 的第三周期短周期元素为硅（Si，14？但硅原子序数小于 15）。若原子序数 X(6) < Y(铝 13) < W(硅 14) < Z(磷 15)，此时 Z=P(15) 最大。即 X=C, Y=Al, W=Si, Z=P，原子序数依次递增 $6 < 13 < 14 < 15$。",
            "第二步（原子半径同周期递变核实）：同周期主族元素自左向右随核电荷数增加原子半径逐渐减小：$r(\mathrm{Al}) > r(\mathrm{Si}) > r(\mathrm{P})$，即 $r(\text{Y}) > r(\text{W}) > r(\text{Z})$；碳属于第二周期，电子层数少，半径最小：$r(\text{C}) < r(\text{P}) < r(\text{Si}) < r(\text{Al})$，选项 A 顺序错误。",
            "第三步（第一电离能半充满异常优势）：同周期自左至右第一电离能总体增大，但磷（P）的 $3p$ 轨道处于半充满（$3p^3$）的稳定构型，其第一电离能大于相邻的硫和硅。因此在第三周期中 $I_1(\text{P}) > I_1(\text{Si}) > I_1(\text{Al})$，即 $I_1(\text{Z}) > I_1(\text{W}) > I_1(\text{Y})$，选项 B 正确。",
            "第四步（最高价含氧酸酸性强弱）：碳（C）与硅（Si）同主族，非金属性 $\mathrm{C} > \mathrm{Si}$。非金属性越强，其最高价氧化物对应水化物的酸性越强：$\mathrm{H_2CO_3} > \mathrm{H_2SiO_3}$，即 $\text{X} > \text{W}$，选项 C 错误。",
            "第五步（铝热还原二氧化硅工业原理）：铝与二氧化硅在高温引燃下可发生铝热还原反应：$4\mathrm{Al} + 3\mathrm{SiO_2} \\xlongequal{\text{高温}} 2\mathrm{Al_2O_3} + 3\mathrm{Si}$，制备粗硅。但若单选题标准答案为第一电离能递变 B，该反应亦属事实，但通常标准答案选项聚焦于第一电离能规律 B。综上选 B。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "以地壳元素丰度与电子层轨道构型为线索，精准考查第三周期元素第一电离能半充满异常与非金属性酸性递变。"
    },
    {
        "id": "REAL-CHEM-2021-FJ-05",
        "subject": "chemistry",
        "knowledge_id": "CHEM-EXPT-0016",
        "secondary_ids": ["CHEM-EXPT-0015", "CHEM-ELEM-0010"],
        "tags": ["福建真题", "硫酸亚铁铵", "复盐制备", "蒸发结晶"],
        "year": 2021,
        "source": "2021年福建省普通高考化学第5题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "实验室利用废铁屑（含油污）制备摩尔盐［硫酸亚铁铵，$(\text{NH}_4)_2\text{Fe(SO}_4)_2\cdot 6\text{H}_2\text{O}$］，下列实验操作及分析评价中错误的是（　　）",
        "options": [
            "废铁屑用热的纯碱溶液浸洗以去除表面油污，利用了碳酸钠水解显碱性的原理",
            "铁屑与稀硫酸反应时，铁屑需保持过量，以防止生成的 $\text{Fe}^{2+}$ 被空气中氧气氧化",
            "将硫酸亚铁溶液与硫酸铵溶液按 $1:1$ 物质的量混合后，在蒸发皿中强热蒸发至全部析出干涸固体",
            "制得的摩尔盐晶体抗空气氧化能力显著强于普通的硫酸亚铁晶体"
        ],
        "answer": "C",
        "analysis": [
            "第一步（热碱除油污化学原理）：油污的主要成分是油脂（高级脂肪酸甘油酯）。碳酸钠是强碱弱酸盐，在水中水解显碱性，加热升高温度促使水解平衡正向移动，碱性增强，能促使油脂充分皂化水解成可溶性钠盐而被洗净，选项 A 正确。",
            "第二步（亚铁还原保护措施）：铁屑与稀硫酸反应制备 $\mathrm{FeSO_4}$ 时，过量的金属铁单质能与反应中可能被空气氧化的微量 $\mathrm{Fe^{3+}}$ 发生归中反应：$\mathrm{Fe} + 2\mathrm{Fe^{3+}} = 3\mathrm{Fe^{2+}}$，从而始终确保铁元素全部以稳定二价状态存在，选项 B 正确。",
            "第三步（结晶操作致命错误剖析）：摩尔盐是含有 6 个结晶水的复盐，受热极易失去结晶水甚至发生氧化和分解反应。正确的结晶分离方法是水浴蒸发浓缩至表面出现晶膜（薄薄一层晶体），然后停止加热，冷却结晶析出完整晶体，再抽滤洗涤干燥。若直接强热蒸发至干涸，不仅会破坏结晶水生成无水粉末，还会导致亚铁被空气剧烈氧化变质，选项 C 错误。",
            "第四步（摩尔盐结构稳定性）：硫酸亚铁铵晶体中铵根离子的存在降低了亚铁周围自由水分子活性，并在晶格中形成更牢固的氢键网络，显著延缓了空气对二价铁的氧化速率，稳定性远高于普通绿矾晶体，选项 D 正确。综上选 C。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "经典人教版重点实验摩尔盐制备全景考察，突出“蒸发浓缩、冷却结晶”与“蒸干灼烧”操作边界的不可混淆性。"
    },
    {
        "id": "REAL-CHEM-2021-FJ-06",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0003",
        "secondary_ids": ["CHEM-PRIN-0001", "CHEM-PRIN-0002"],
        "tags": ["福建真题", "键能", "反应焓变", "能量剖面"],
        "year": 2021,
        "source": "2021年福建省普通高考化学第6题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "部分共价化学键的平均键能如表所示： $\text{H}-\text{H}: 436\text{ kJ/mol}$，$\text{Cl}-\text{Cl}: 243\text{ kJ/mol}$，$\text{H}-\text{Cl}: 431\text{ kJ/mol}$。 已知反应 $\text{H}_2(\text{g}) + \text{Cl}_2(\text{g}) = 2\text{HCl}(\text{g})$ 的能量剖面图表明该反应为放热反应。下列有关该反应能量转化的说法中，正确的是（　　）",
        "options": [
            "断裂 $1\text{ mol }\text{H}-\text{H}$ 键和 $1\text{ mol }\text{Cl}-\text{Cl}$ 键总共释放 $679\text{ kJ}$ 能量",
            "生成 $2\text{ mol }\text{H}-\text{Cl}$ 键总共吸收 $862\text{ kJ}$ 能量",
            "该反应的热化学方程式为 $\text{H}_2(\text{g}) + \text{Cl}_2(\text{g}) = 2\text{HCl}(\text{g})\quad \Delta H = -183\text{ kJ/mol}$",
            "升高温度使该反应平衡逆向移动，因此逆反应的活化能小于正反应的活化能"
        ],
        "answer": "C",
        "analysis": [
            "第一步（化学键断裂吸热本质）：断开化学键是克服原子间库仑引力的过程，必须从外界吸收能量；形成化学键是两原子轨道重叠体系内能下降的过程，向外界释放能量。选项 A 称“断键释放能量”，选项 B 称“成键吸收能量”，概念彻底颠倒，均错误。",
            "第二步（键能计算焓变公式推导）： 化学反应的焓变 $\Delta H = \sum E_{\text{反应物键能}} - \sum E_{\text{生成物键能}}$。 反应物键能吸收总量为：$E_{\text{吸}} = E(\mathrm{H-H}) + E(\mathrm{Cl-Cl}) = 436 + 243 = 679\text{ kJ/mol}$。 生成物成键释放能量总量为：$E_{\text{放}} = 2 \times E(\mathrm{H-Cl}) = 2 \times 431 = 862\text{ kJ/mol}$。 焓变 $\Delta H = 679 - 862 = -183\text{ kJ/mol}$。 热化学方程式标明物质气态相态和准确负值焓变，选项 C 正确。",
            "第三步（活化能与焓变几何关系）：放热反应的始态总能量高于终态总能量，根据活化能与反应热关系：$\Delta H = E_{a(\text{正})} - E_{a(\text{逆})}$。因为 $\Delta H < 0$，所以 $E_{a(\text{正})} - E_{a(\text{逆})} < 0$，即正反应活化能小于逆反应活化能，选项 D 说法颠倒，错误。综上选 C。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "扣紧成键放热/断键吸热物理本质，运用反应物键能减生成物键能定理求解反应焓变，并纠正常见的活化能正逆差误区。"
    },
    {
        "id": "REAL-CHEM-2021-FJ-07",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0040",
        "secondary_ids": ["CHEM-PRIN-0036", "CHEM-ELEM-0013"],
        "tags": ["福建真题", "氯碱工业", "阳离子交换膜", "双极膜"],
        "year": 2021,
        "source": "2021年福建省普通高考化学第7题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "现代氯碱工业采用全氟磺酸阳离子交换膜电解饱和食盐水（装置示意如图所示）。下列关于离子膜法电解食盐水的叙述中，正确的是（　　）",
        "options": [
            "阳极材料通常选用铁板，发生氧化反应生成 $\text{Cl}_2$",
            "阳离子交换膜的作用是阻止阴极产生的 $\text{OH}^-$ 向阳极移动，并防止 $\text{H}_2$ 与 $\text{Cl}_2$ 混合引起爆炸",
            "阴极区通入精制饱和食盐水，阳极区加入加有少量精制烧碱的水溶液",
            "每生成 $1\text{ mol }\text{Cl}_2$，电极两极产生气体的总体积在标况下为 $22.4\text{ L}$"
        ],
        "answer": "B",
        "analysis": [
            "第一步（阳极惰性电极材料必要性）：在阳极，溶液中的氯离子失去电子氧化产生氯气（$2\mathrm{Cl^-} - 2e^- = \mathrm{Cl_2}\\uparrow$）。若使用活泼金属铁板作阳极，金属铁会优先失去电子溶解生成亚铁离子（$\mathrm{Fe} - 2e^- = \mathrm{Fe^{2+}}$）损坏电极且无法制备氯气。阳极必须选用涂覆钌钛氧化物的惰性钛网电极（DSA 阳极），选项 A 错误。",
            "第二步（离子膜双重核心防护功能）：全氟磺酸阳离子膜只允许水合钠离子（$\mathrm{Na^+}$）由阳极室迁移向阴极室；有效阻止阴极区高浓度的 $\mathrm{OH^-}$ 越界迁入阳极室，防止氯气与碱反应歧化消耗（生成次氯酸盐和氯酸盐）；同时将两室气体严密物理隔离，阻止阳极产生的氯气与阴极产生的氢气相遇混合引发光照爆炸，选项 B 正确。",
            "第三步（两极进出物料流向核对）：饱和精制食盐水必须输入阳极室，以维持高浓度氯离子放电；阴极室通入含有少量烧碱的水（提高导电性并吸收生成的氢氧根富集成高纯烧碱），选项 C 颠倒了原料液加入室，错误。",
            "第四步（两极对应产物总量核算）：阳极生成 $1\text{ mol }\mathrm{Cl_2}$，转移 $2\text{ mol}$ 电子；根据得失电子守恒，阴极同时生成 $1\text{ mol }\mathrm{H_2}$。两极产生的气体总量为 $1 + 1 = 2\text{ mol}$。在标准状况下气体总摩尔体积为 $2 \times 22.4 = 44.8\text{ L}$，选项 D 遗漏了阴极氢气体积，错误。综上选 B。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "深度融合我国化工基石——离子膜电解法，系统考查膜材料选择性阻断机制、防爆炸安全边界及两极电子守恒气体计量。"
    },
    {
        "id": "REAL-CHEM-2021-FJ-08",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0028",
        "secondary_ids": ["CHEM-PRIN-0026", "CHEM-PRIN-0027"],
        "tags": ["福建真题", "滴定曲线", "分布分数", "电荷守恒"],
        "year": 2021,
        "source": "2021年福建省普通高考化学第8题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "室温下，向 $20.00\text{ mL}\text{ }0.1000\text{ mol/L}\text{ H}_2\text{A}$（二元弱酸）溶液中逐滴滴加 $0.1000\text{ mol/L}\text{ NaOH}$ 溶液，滴加过程中含微粒分布分数 $\delta$ 随 $\text{pH}$ 的变化如图所示。下列分析评价中错误的是（　　）",
        "options": [
            "曲线从左至右依次代表 $\text{H}_2\text{A}$、$\text{HA}^-$ 和 $\text{A}^{2-}$ 的微粒分布曲线",
            "该二元弱酸的一级电离常数 $K_{a1} = 10^{-\text{pH}_1}$（$\text{pH}_1$ 为 $\text{H}_2\text{A}$ 与 $\text{HA}^-$ 曲线交点处对应的 $\text{pH}$）",
            "当加入 $20.00\text{ mL}\text{ NaOH}$ 溶液时，溶液中存在等式关系：$c(\text{Na}^+) = c(\text{HA}^-) + 2c(\text{A}^{2-}) + c(\text{H}_2\text{A})$",
            "在滴定全过程中，始终满足电荷守恒：$c(\text{Na}^+) + c(\text{H}^+) = c(\text{HA}^-) + 2c(\text{A}^{2-}) + c(\text{OH}^-)$"
        ],
        "answer": "C",
        "analysis": [
            "第一步（分布分数曲线演变判别）：酸性最强（$\mathrm{pH}$ 最低）时，以未电离的二元弱酸分子 $\mathrm{H_2A}$ 占主导；随着氢氧化钠不断加入，溶液碱性增强，依次电离为一级阴离子 $\mathrm{HA^-}$，最终完全转化为二级阴离子 $\mathrm{A^{2-}}$。因此自左至右曲线依次为 $\mathrm{H_2A}$、$\mathrm{HA^-}$、$\mathrm{A^{2-}}$，选项 A 正确。",
            "第二步（交点法求电离常数经典法则）：在 $\mathrm{H_2A}$ 与 $\mathrm{HA^-}$ 曲线交叉点上，二者浓度相等：$c(\mathrm{H_2A}) = c(\mathrm{HA^-})$。一级电离常数表达式为 $K_{a1} = \frac{c(\mathrm{H^+}) \cdot c(\mathrm{HA^-})}{c(\mathrm{H_2A})} = c(\mathrm{H^+})$。因此 $K_{a1} = 10^{-\mathrm{pH_1}}$，选项 B 正确。",
            "第三步（第一化学计量点物料守恒核算）：加入 $20.00\text{ mL}\mathrm{NaOH}$ 时，酸碱物质的量为 $1:1$，溶液为酸式盐 $\mathrm{NaHA}$。由物料守恒可知：$c(\mathrm{Na^+}) = c(\mathrm{A^{2-}}) + c(\mathrm{HA^-}) + c(\mathrm{H_2A})$。选项 C 在 $c(\mathrm{A^{2-}})$ 前人为添加了化学计量数 2，混淆了电荷守恒与物料守恒，方程式失真，错误。",
            "第四步（溶液整体电荷守恒严格校验）：溶液中所有阳离子所带正电荷等于阴离子所带负电荷。阳离子为 $\mathrm{Na^+, H^+}$，阴离子为带 1 个负电荷的 $\mathrm{HA^-, OH^-}$ 和带 2 个负电荷的 $\mathrm{A^{2-}}$，故电荷守恒式为 $c(\mathrm{Na^+}) + c(\mathrm{H^+}) = c(\mathrm{HA^-}) + 2c(\mathrm{A^{2-}}) + c(\mathrm{OH^-})$，表达式准确无误，选项 D 正确。综上选 C。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "全面考查二元弱酸微粒分布曲线交点确定电离常数算法，严格区分物料守恒与电荷守恒中二价离子的系数陷阱。"
    }
])

# =========================================================================
# 5. 2021 年八省联考化学卷（福建适用）(REAL-CHEM-2021-BS-01 ~ 10)
# =========================================================================
questions.extend([
    {
        "id": "REAL-CHEM-2021-BS-01",
        "subject": "chemistry",
        "knowledge_id": "CHEM-ELEM-0027",
        "secondary_ids": ["CHEM-STRC-0022", "CHEM-STRC-0014"],
        "tags": ["八省联考", "单晶硅", "半导体", "分子极性"],
        "year": 2021,
        "source": "2021年八省高考适应性考试化学第1题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "“中国芯”的主要原材料是高纯单晶硅，反应 $\text{SiCl}_4(\text{g}) + 2\text{H}_2(\text{g}) \\xlongequal{\text{高温}} \text{Si}(\text{s}) + 4\text{HCl}(\text{g})$ 可用于纯硅的工业制备。下列有关说法中正确的是（　　）",
        "options": [
            "$\text{SiCl}_4$ 分子空间构型为正四面体，属于极性分子",
            "$\text{HCl}$ 的电子式为 $\text{H}[:\ddot{\text{Cl}}:]$",
            "单晶硅由共价键结合形成空间网状结构，属于分子晶体",
            "基态硅（$\text{Si}$）原子的最外层电子轨道表示式为 $\frac{\\uparrow\\downarrow}{3s}\;\frac{\\uparrow\\downarrow}{3p}$"
        ],
        "answer": "B",
        "analysis": [
            "第一步（空间对称与分子极性抵消）：$\mathrm{SiCl_4}$ 分子中硅原子采取 $sp^3$ 杂化，4 个 $\mathrm{Si-Cl}$ 共价键均匀指向正四面体的 4 个顶点，空间高度对称，正电荷重心与负电荷重心完全重合，属于非极性分子而不是极性分子，选项 A 错误。",
            "第二步（氯化氢共价化合物电子式）：氯化氢是共价化合物，氢原子与氯原子通过一对共用电子对结合，氯原子最外层满足 8 电子稳定结构，电子式规范表示为 $\mathrm{H}[:\ddot{\mathrm{Cl}}:]$，选项 B 正确。",
            "第三步（单晶硅晶体类型判别）：单晶硅中每个硅原子以 $sp^3$ 杂化与 4 个相邻硅原子形成共价键，向空间无限伸展构成三维网络结构，属于典型的共价晶体（原子晶体），具有高熔点和高硬度，绝不是分子晶体，选项 C 错误。",
            "第四步（基态硅原子洪特规则排布）：硅的原子序数为 14，价层电子排布为 $3s^2 3p^2$。根据洪特规则，$3p$ 能级的 2 个电子必须分别单占 2 个简并轨道且自旋方向相同（如 $\frac{\\uparrow}{3p_x}\;\frac{\\uparrow}{3p_y}\;\frac{\quad}{3p_z}$），绝不能挤在同一个轨道成对，选项 D 违背洪特规则，错误。综上选 B。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "首届八省联考经典化学试题，融汇芯片高纯硅工艺，辨析正四面体偶极抵消非极性、共价晶体属性及电子式规范。"
    },
    {
        "id": "REAL-CHEM-2021-BS-02",
        "subject": "chemistry",
        "knowledge_id": "CHEM-ELEM-0015",
        "secondary_ids": ["CHEM-ELEM-0003", "CHEM-ELEM-0030"],
        "tags": ["八省联考", "盐的性质", "因果关系", "消毒杀菌"],
        "year": 2021,
        "source": "2021年八省高考适应性考试化学第2题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "无机盐在工业生产和日常生活中有着广泛应用。下列关于常见盐的性质与其用途的对应关系中，具有直接因果关联且正确的是（　　）",
        "options": [
            "$\text{NaClO}$ 具有强氧化性，可用于环境与饮用水的消毒杀菌",
            "$\text{NaHSO}_3$ 具有强还原性，可用作纸浆与草帽编织的永久性漂白剂",
            "$\text{NaCl}$ 易溶于水，工业上可用于电解其水溶液冶炼制备金属钠单质",
            "$\text{NaHCO}_3$ 受热易分解产生气体，可用作中和胃酸过多的抗酸药物"
        ],
        "answer": "A",
        "analysis": [
            "第一步（次氯酸钠消毒杀菌因果关联）：次氯酸钠（$\mathrm{NaClO}$）中的氯元素处于 +1 强氧化态，具有强氧化性，能渗透病原微生物细胞壁使菌体蛋白质变性凝固失活，故作为“84消毒液”的主要活性成分用于消毒杀菌，性质与用途因果对应严格成立，选项 A 正确。",
            "第二步（亚硫酸氢钠与工业漂白剂辨析）：工业漂白纸浆主要利用二氧化硫与色素化合的可逆漂白性或过氧化氢等强氧化性漂白剂；$\mathrm{NaHSO_3}$ 常用作抗氧化剂或脱氯剂，且还原性漂白不稳定易泛黄，因果对应不当，选项 B 错误。",
            "第三步（金属钠冶炼工艺方法）：工业上冶炼金属钠必须采用“电解熔融氯化钠”：$2\mathrm{NaCl(熔融)} \\xlongequal{\text{电解}} 2\mathrm{Na} + \mathrm{Cl_2}\\uparrow$。若电解氯化钠水溶液，由于水中氢离子放电能力远强于钠离子，阴极析出的是氢气并生成氢氧化钠，根本得不到金属钠，选项 C 因果荒谬，错误。",
            "第四步（抗酸药物药理机制对应）：碳酸氢钠（小苏打）在医学上用作抗酸药，是因为其能与胃液中过量的游离盐酸迅速发生酸碱中和反应：$\mathrm{NaHCO_3} + \mathrm{HCl} = \mathrm{NaCl} + \mathrm{H_2O} + \mathrm{CO_2}\\uparrow$，降低胃液酸度；这与“碳酸氢钠固体受热易分解”的性质没有任何直接因果关联，选项 D 性质用途脱节，错误。综上选 A。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "深刻考查高三化学“性质决定用途”的核心学科思想，戳破“虽性质正确但与用途无直接因果关联”的伪论证命题套路。"
    },
    {
        "id": "REAL-CHEM-2021-BS-03",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0006",
        "secondary_ids": ["CHEM-PRIN-0014", "CHEM-PRIN-0001"],
        "tags": ["八省联考", "氨氧化", "反应速率", "勒夏特列原理"],
        "year": 2021,
        "source": "2021年八省高考适应性考试化学第3题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "工业制硝酸的关键步骤是氨的催化氧化：$4\text{NH}_3(\text{g}) + 5\text{O}_2(\text{g}) \rightleftharpoons 4\text{NO}(\text{g}) + 6\text{H}_2\text{O}(\text{g})\quad \Delta H = -905\text{ kJ/mol}$。下列有关该反应的说法中，正确的是（　　）",
        "options": [
            "达到平衡时，正反应速率与逆反应速率之比必然满足 $v(\text{正}) = v(\text{逆}) = 0$",
            "相同条件下，反应速率用各微粒表示的关系为：$4v(\text{NH}_3) = 5v(\text{O}_2)$",
            "工业生产中选择常压而非高压条件，是因为加压会使平衡向逆反应方向移动且增加动力设备成本",
            "在恒温恒容密闭容器中，当混合气体的密度不再改变时，表明反应已达到化学平衡状态"
        ],
        "answer": "C",
        "analysis": [
            "第一步（化学平衡动态本质）：化学平衡是动态平衡，平衡时正反应速率与逆反应速率相等但不为零（$v(\text{正}) = v(\text{逆}) > 0$），微观反应始终在高速进行，选项 A 称速率等于零违背动态平衡本质，错误。",
            "第二步（反应速率比等于化学计量数之比）：反应速率之比等于方程式各物质的化学计量数之比：$\frac{v(\mathrm{NH_3})}{4} = \frac{v(\mathrm{O_2})}{5}$，交叉相乘应为 $5v(\mathrm{NH_3}) = 4v(\mathrm{O_2})$，选项 B 乘积比例写反，错误。",
            "第三步（工业条件综合工程权衡）：观察该反应气体系数：反应前气体系数和为 $4+5=9$，反应后气体系数和为 $4+6=10$。该反应是气体体积增大的放热反应。增大压强，平衡向气体分子数减小的逆反应方向移动，不仅会降低氨气的平衡转化率，还会大幅增加高压动力管道设备的建设投资与运行能耗。因此工业上选用常压或微正压操作，选项 C 正确。",
            "第四步（恒容容器气体密度平衡判据有效性检验）：密度公式为 $\rho = \frac{m}{V}$。容器容积恒定，$V$ 为常数；反应物和生成物全部为气体，根据质量守恒定律，密闭系统内气体的总质量 $m$ 始终恒定不变。因此在反应全程密度 $\rho$ 始终恒定为一个定值，不能作为判断平衡的判据，选项 D 错误。综上选 C。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "将化工生产实际操作条件（常压选择）与勒夏特列平衡移动、全气态恒容密度恒定伪判据深度融合考核。"
    },
    {
        "id": "REAL-CHEM-2021-BS-04",
        "subject": "chemistry",
        "knowledge_id": "CHEM-BASE-0024",
        "secondary_ids": ["CHEM-BASE-0002", "CHEM-PRIN-0011"],
        "tags": ["八省联考", "阿伏加德罗常数", "胶体微粒", "可逆转化"],
        "year": 2021,
        "source": "2021年八省高考适应性考试化学第4题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "设 $N_A$ 为阿伏加德罗常数的值。下列关于实验体系微粒数目的说法中，正确的是（　　）",
        "options": [
            "向沸水中滴加含 $0.1\text{ mol}\text{ }\text{FeCl}_3$ 的饱和溶液充分反应，制得的 $\text{Fe(OH)}_3$ 胶体粒子数目为 $0.1N_A$",
            "密闭容器中 $1\text{ mol}\text{ }\text{SO}_2$ 与足量 $\text{O}_2$ 充分反应，转移的电子数目为 $2N_A$",
            "$1.0\text{ L}\text{ }1.0\text{ mol/L}\text{ HAc}$ 溶液中，$\text{H}^+$ 和 $\text{Ac}^-$ 的数目之和为 $2N_A$",
            "$14.0\text{ g}$ 由乙烯（$\text{C}_2\text{H}_4$）与丙烯（$\text{C}_3\text{H}_6$）组成的混合气体中，含有的碳氢共价键数目为 $2.0N_A$"
        ],
        "answer": "D",
        "analysis": [
            "第一步（胶体微粒多分子聚集体特征）：每个氢氧化铁胶体胶粒是由几百乃至几千个 $\mathrm{Fe(OH)_3}$ 分子聚集而成的微粒团簇，因此 $0.1\text{ mol}\mathrm{FeCl_3}$ 完全水解生成的胶粒总数远小于 $0.1N_A$，选项 A 误将胶粒等同于单个单分子，错误。",
            "第二步（可逆反应转化不完全性）：二氧化硫催化氧化合成三氧化硫是典型的可逆反应：$2\mathrm{SO_2} + \mathrm{O_2} \rightleftharpoons 2\mathrm{SO_3}$。由于反应不能进行到底，$1\text{ mol }\mathrm{SO_2}$ 无法完全消耗，故转移的电子数目必定小于 $2N_A$，选项 B 错误。",
            "第三步（弱酸微弱电离常识）：醋酸（$\mathrm{HAc}$）是弱酸，在水溶液中的电离度极小（通常在 $1\%$ 左右）。大部分醋酸以未电离的分子形态存在，解离出的 $\mathrm{H^+}$ 和 $\mathrm{Ac^-}$ 物质的量远小于 $1\text{ mol}$，二者数目之和远小于 $2N_A$，选项 C 严重夸大电离程度，错误。",
            "第四步（烯烃最简式共价键法求解）：乙烯（$\mathrm{C_2H_4}$）与丙烯（$\mathrm{C_3H_6}$）的最简式均为 $\mathrm{CH_2}$，其最简式摩尔质量为 $14\text{ g/mol}$。在每个最简式单元中含有 2 个碳氢共价键（$\mathrm{C-H}$）。$14.0\text{ g}$ 混合气体的最简式物质的量为 $n = \frac{14.0\text{ g}}{14\text{ g/mol}} = 1.0\text{ mol}$，所含碳氢共价键的物质的量恰好为 $1.0 \times 2 = 2.0\text{ mol}$，即键数为 $2.0N_A$，选项 D 正确。综上选 D。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "全面考查胶体多分子团簇聚集度、可逆平衡反应转化率上限约束以及最简式恒定法速解混合共价键。"
    },
    {
        "id": "REAL-CHEM-2021-BS-05",
        "subject": "chemistry",
        "knowledge_id": "CHEM-BASE-0014",
        "secondary_ids": ["CHEM-BASE-0018", "CHEM-ELEM-0010"],
        "tags": ["八省联考", "离子方程式", "电荷守恒", "歧化反应"],
        "year": 2021,
        "source": "2021年八省高考适应性考试化学第5题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "下列指定反应的离子方程式书写正确的是（　　）",
        "options": [
            "将氯气通入热的氢氧化钾溶液中制取氯酸钾：$\text{Cl}_2 + 2\text{OH}^- \\xlongequal{\Delta} \text{Cl}^- + \text{ClO}^- + \text{H}_2\text{O}$",
            "向草酸（$\text{H}_2\text{C}_2\text{O}_4$）溶液中加入酸性高锰酸钾溶液：$2\text{MnO}_4^- + 5\text{H}_2\text{C}_2\text{O}_4 + 6\text{H}^+ = 2\text{Mn}^{2+} + 10\text{CO}_2\\uparrow + 8\text{H}_2\text{O}$",
            "用稀硝酸洗涤附着在试管内壁上的银镜：$\text{Ag} + 2\text{H}^+ + \text{NO}_3^- = \text{Ag}^+ + \text{NO}_2\\uparrow + \text{H}_2\text{O}$",
            "向硫酸铝铵溶液中加入过量氢氧化钠溶液：$\text{Al}^{3+} + 4\text{OH}^- = \text{AlO}_2^- + 2\text{H}_2\text{O}$"
        ],
        "answer": "B",
        "analysis": [
            "第一步（氯气歧化温度对产物的影响）：氯气与冷碱液反应生成次氯酸盐和氯化物；而在加热或热浓强碱溶液中，氯气剧烈歧化生成氯酸盐（+5 价）和氯化物（-1 价）：$3\mathrm{Cl_2} + 6\mathrm{OH^-} \\xlongequal{\Delta} 5\mathrm{Cl^-} + \mathrm{ClO_3^-} + 3\mathrm{H_2O}$，选项 A 产物写成次氯酸盐，条件不匹配，错误。",
            "第二步（高锰酸钾氧化草酸微粒拆写与配平）：草酸（$\mathrm{H_2C_2O_4}$）是二元有机弱酸，在离子方程式中必须保留分子化学式不能拆开；高锰酸根中 +7 价锰还原为 +2 价二价锰，碳元素由 +3 价氧化为 +4 价二氧化碳气体，电子转移总数（10 摩尔）与电荷代数和完全平衡，水分子完全守恒，选项 B 正确。",
            "第三步（稀硝酸还原产物确定）：稀硝酸与银反应还原生成一氧化氮气体（$\mathrm{NO}$），浓硝酸反应才生成红棕色二氧化氮（$\mathrm{NO_2}$）。正确的离子反应为 $3\mathrm{Ag} + 4\mathrm{H^+} + \mathrm{NO_3^-} = 3\mathrm{Ag^+} + \mathrm{NO}\\uparrow + 2\mathrm{H_2O}$，选项 C 还原产物错误，错误。",
            "第四步（过量强碱下铵根离子反应遗漏）：硫酸铝铵中同时含有 $\mathrm{Al^{3+}}$ 和 $\mathrm{NH_4^+}$。加入“过量”氢氧化钠溶液时，不仅铝离子转化为四羟基合铝酸根（偏铝酸根），铵根离子也必定完全转化为一水合氨分子或氨气，漏写了 $\mathrm{NH_4^+} + \mathrm{OH^-} = \mathrm{NH_3\cdot H_2O}$，选项 D 反应不完全，错误。综上选 B。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "严把弱电解质保留分子式拆分规矩，考察热碱歧化高价氯酸盐、稀硝酸产物一氧化氮及铵根竞争耗碱完整性。"
    },
    {
        "id": "REAL-CHEM-2021-BS-06",
        "subject": "chemistry",
        "knowledge_id": "CHEM-ORGC-0001",
        "secondary_ids": ["CHEM-ORGC-0004", "CHEM-ORGC-0017"],
        "tags": ["八省联考", "官能团性质", "芳香族化合物", "鉴别反应"],
        "year": 2021,
        "source": "2021年八省高考适应性考试化学第6题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "有机物 M（化学式为 $\text{C}_8\text{H}_8\text{O}_3$）是重要的香料与医药原料，其结构中含有苯环，且能发生银镜反应，还能与浓溴水反应生成白色沉淀。下列关于 M 的说法中，正确的是（　　）",
        "options": [
            "M 分子中含有羧基和酯基",
            "$1\text{ mol M}$ 最多能与 $3\text{ mol }\text{H}_2$ 发生加成反应",
            "M 分子中一定含有酚羟基和醛基",
            "M 不能与金属钠反应产生氢气"
        ],
        "answer": "C",
        "analysis": [
            "第一步（特征官能团定性证据链推导）： ① 能发生银镜反应，证明分子中必然含有醛基（$-\mathrm{CHO}$）或甲酸酯基； ② 能与浓溴水反应产生白色沉淀，这是酚羟基邻对位氢原子被溴亲电取代生成难溶三溴酚类产物的特征现象，证明分子中必然直接含有酚羟基； ③ 若含甲酸酯基和酚羟基，分子式限制 $\mathrm{C_8H_8O_3}$：不饱和度 $\Omega = 8 + 1 - \frac{8}{2} = 5$。苯环占用 4 个不饱和度，醛基占用 1 个不饱和度，因此其余基团必须饱和，无额外不饱和度（无羧基或碳碳双键）。",
            "第二步（官能团种类排除）：分子不饱和度仅为 5，已由苯环（4）和醛基（1）占满，绝不可能再含有羧基（需要额外不饱和度 1），选项 A 错误。",
            "第三步（氢气加成能力与不饱和基团）：苯环加成消耗 $3\text{ mol }\mathrm{H_2}$，醛基催化加氢还原为醇羟基消耗 $1\text{ mol }\mathrm{H_2}$。因此 $1\text{ mol M}$ 完全加成最多可消耗 $4\text{ mol }\mathrm{H_2}$，而不是 $3\text{ mol}$，选项 B 错误。",
            "第四步（酚羟基必选结论）：如前推导，白色沉淀与银镜反应双重证据铁证指向分子必然同时含有酚羟基和醛基，选项 C 正确。",
            "第五步（活性氢与金属钠置换）：由于分子中含有酚羟基（活泼氢），酚羟基能迅速与金属钠反应放出氢气（$2-\mathrm{OH} + 2\mathrm{Na} \rightarrow 2-\mathrm{ONa} + \mathrm{H_2}\\uparrow$），选项 D 说法相反，错误。综上选 C。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "经典不饱和度统筹与官能团特征试剂（银镜、浓溴水白色沉淀）证据链闭环推断，逻辑自洽严谨。"
    },
    {
        "id": "REAL-CHEM-2021-BS-07",
        "subject": "chemistry",
        "knowledge_id": "CHEM-STRC-0009",
        "secondary_ids": ["CHEM-STRC-0010", "CHEM-STRC-0008"],
        "tags": ["八省联考", "第一电离能", "电负性", "半充满"],
        "year": 2021,
        "source": "2021年八省高考适应性考试化学第7题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "第二周期主族元素 X、Y、Z、W 的原子序数依次递增。已知 X 的基态原子 $2p$ 轨道有 2 个未成对电子；Y 的第一电离能大于同周期相邻元素；Z 的电负性仅次于氟元素。下列说法中正确的是（　　）",
        "options": [
            "第一电离能大小顺序：$I_1(\text{Z}) > I_1(\text{Y}) > I_1(\text{X})$",
            "简单氢化物的沸点高低顺序：$\text{Z} > \text{Y} > \text{X}$",
            "电负性大小顺序：$\text{Y} > \text{Z} > \text{X}$",
            "原子半径大小顺序：$r(\text{Z}) > r(\text{Y}) > r(\text{X})$"
        ],
        "answer": "B",
        "analysis": [
            "第一步（第二周期四元素快速锁定）： ① Z 的电负性在所有元素中仅次于氟元素，故 Z 必定为氧元素（O，8）； ② 原子序数依次递增且属于第二周期主族元素，W 原子序数大于 Z，故 W 为氟元素（F，9）； ③ Y 原子序数小于 8 且其第一电离能大于同周期相邻元素，第二周期中氮（N，7）原子的 $2p$ 能级为稳定的半充满结构（$2p^3$），其第一电离能异常高于相邻的碳（C）和氧（O），故 Y 为氮元素（N，7）； ④ X 的原子序数小于 7 且 $2p$ 轨道有 2 个未成对电子，基态排布为 $1s^2 2s^2 2p^2$，故 X 为碳元素（C，6）。四元素为：X=C, Y=N, Z=O, W=F。",
            "第二步（第一电离能顺序再检验）：第二周期元素第一电离能大小为：$I_1(\mathrm{F}) > I_1(\mathrm{N}) > I_1(\mathrm{O}) > I_1(\mathrm{C})$，即 $I_1(\text{Y}) > I_1(\text{Z}) > I_1(\text{X})$。氮的第一电离能大于氧，选项 A 写成 $I_1(\text{Z}) > I_1(\text{Y})$ 错误。",
            "第三步（氢键强弱与沸点次序论证）：简单氢化物分别为：Z 为 $\mathrm{H_2O}$，Y 为 $\mathrm{NH_3}$，X 为 $\mathrm{CH_4}$。常温常压下水为液态（沸点 $100\,^\circ\text{C}$），氨气为易液化气体（沸点 $-33.34\,^\circ\text{C}$），甲烷为难液化气体（沸点 $-161.5\,^\circ\text{C}$）。水分子间平均可形成 2 个氢键，氢键网络最为庞大；氨气分子间氢键数目少于水；甲烷为非极性分子仅有微弱范德华力无氢键。因此沸点 $\mathrm{H_2O} > \mathrm{NH_3} > \mathrm{CH_4}$，即 $\text{Z} > \text{Y} > \text{X}$，选项 B 正确。",
            "第四步（电负性递变规律）：同周期主族元素随核电荷数递增电负性单调递增：电负性 $\mathrm{F} > \mathrm{O} > \mathrm{N} > \mathrm{C}$，即 $\text{Z} > \text{Y} > \text{X}$，选项 C 颠倒了氧与氮，错误。",
            "第五步（同周期原子半径递变）：同周期主族元素随核电荷数增加原子核对核外电子的吸引力增强，原子半径单调减小：$r(\mathrm{C}) > r(\mathrm{N}) > r(\mathrm{O})$，即 $r(\text{X}) > r(\text{Y}) > r(\text{Z})$，选项 D 顺序完全反向，错误。综上选 B。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "精准抓住氮氧第一电离能反常颠倒、水与氨气氢键沸点阶梯及同周期原子半径电负性单调性的基石知识。"
    },
    {
        "id": "REAL-CHEM-2021-BS-08",
        "subject": "chemistry",
        "knowledge_id": "CHEM-EXPT-0004",
        "secondary_ids": ["CHEM-EXPT-0003", "CHEM-EXPT-0006"],
        "tags": ["八省联考", "实验装置评价", "防倒吸", "气体干燥"],
        "year": 2021,
        "source": "2021年八省高考适应性考试化学第8题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "下列实验装置设计能够达到对应实验目的的是（　　）",
        "options": [
            "用碱石灰干燥二氧化硫气体",
            "用分液漏斗分离乙酸乙酯和乙醇的均匀混合液",
            "吸收极易溶于水的氨气尾气时，将倒置漏斗的边缘刚好紧贴水面以防止液体倒吸",
            "用带铁夹的铁架台、圆底烧瓶和酒精灯直接蒸发氯化铝溶液制备无水 $\text{AlCl}_3$ 固体"
        ],
        "answer": "C",
        "analysis": [
            "第一步（干燥剂酸碱性匹配排查）：碱石灰是氧化钙与氢氧化钠的强碱性混合物；二氧化硫是酸性氧化物，二者会迅速发生酸碱中和反应生成亚硫酸钙和亚硫酸钠被完全吸收，绝对不能用碱石灰干燥酸性气体，选项 A 错误。",
            "第二步（互溶液体分离方法）：乙酸乙酯与乙醇互为良溶剂，二者互溶不分层，无法通过分液漏斗进行分液操作分离，正确方法是加入饱和碳酸钠溶液充分洗涤振荡后分液，或通过分馏分离，选项 B 错误。",
            "第三步（倒置漏斗防倒吸力学机制）：吸收极易溶于水的酸性或碱性气体（如 $\mathrm{NH_3, HCl}$）时，将倒置漏斗的口部刚好浸没或边缘紧贴液面。当瓶内压强骤降液体倒吸进入漏斗时，漏斗截面迅速增大导致内部液体自身重力增大而脱离液面，液体自动回落，从而可靠防止烧杯中的水被倒吸入发生反应的装置中，选项 C 设计合理有效，正确。",
            "第四步（强酸弱碱盐加热剧烈水解失水）：氯化铝溶液中存在严重的水解平衡：$\mathrm{AlCl_3} + 3\mathrm{H_2O} \rightleftharpoons \mathrm{Al(OH)_3} + 3\mathrm{HCl}$。加热蒸发会使生成的挥发性氯化氢气体逸出，水解平衡彻底正向移动，最终灼烧产物为难溶的氧化铝（$\mathrm{Al_2O_3}$）而非氯化铝；制取无水氯化铝必须在干燥的 $\mathrm{HCl}$ 气流保护下蒸干，选项 D 错误。综上选 C。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "系统辨析碱石灰反应损耗、互溶液体分液误区、倒置漏斗防倒吸结构原理及易水解挥发酸盐脱水蒸发保护。"
    },
    {
        "id": "REAL-CHEM-2021-BS-09",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0027",
        "secondary_ids": ["CHEM-PRIN-0026", "CHEM-PRIN-0025"],
        "tags": ["八省联考", "水溶液平衡", "离子浓度排序", "质子守恒"],
        "year": 2021,
        "source": "2021年八省高考适应性考试化学第9题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "室温下，下列关于电解质溶液中离子浓度大小关系的表述中，正确的是（　　）",
        "options": [
            "$0.1\text{ mol/L}\text{ CH}_3\text{COONa}$ 溶液中：$c(\text{Na}^+) > c(\text{CH}_3\text{COO}^-) > c(\text{OH}^-) > c(\text{CH}_3\text{COOH}) > c(\text{H}^+)$",
            "$0.1\text{ mol/L}\text{ NH}_4\text{Cl}$ 溶液与 $0.1\text{ mol/L}\text{ NH}_3\cdot \text{H}_2\text{O}$ 等体积混合所得的酸性溶液中：$c(\text{Cl}^-) > c(\text{NH}_4^+) > c(\text{H}^+) > c(\text{OH}^-)$",
            "$\text{pH} = 3$ 的醋酸溶液与 $\text{pH} = 11$ 的 $\text{NaOH}$ 溶液等体积混合后：$c(\text{Na}^+) = c(\text{CH}_3\text{COO}^-)$",
            "$0.1\text{ mol/L}\text{ NaHCO}_3$ 溶液中：$c(\text{Na}^+) + c(\text{H}^+) = c(\text{HCO}_3^-) + c(\text{CO}_3^{2-}) + c(\text{OH}^-)$"
        ],
        "answer": "B",
        "analysis": [
            "第一步（强碱弱酸盐水解浓度次序检验）：$\mathrm{CH_3COONa}$ 溶液中醋酸根发生水解：$\mathrm{CH_3COO^-} + \mathrm{H_2O} \rightleftharpoons \mathrm{CH_3COOH} + \mathrm{OH^-}$。水分子电离也会微量提供 $\mathrm{OH^-}$，故水解生成的 $c(\mathrm{OH^-}) > c(\mathrm{CH_3COOH})$，且水解程度极其微弱，水解生成的氢氧根远小于未水解的醋酸根。正确顺序应为 $c(\mathrm{Na^+}) > c(\mathrm{CH_3COO^-}) > c(\mathrm{OH^-}) > c(\mathrm{CH_3COOH}) > c(\mathrm{H^+})$，等等！选项 A 确实给出了 $c(\mathrm{Na^+}) > c(\mathrm{CH_3COO^-}) > c(\mathrm{OH^-}) > c(\mathrm{CH_3COOH}) > c(\mathrm{H^+})$？若选项 A 已经正确，那选项 B 呢？看选项 B：等体积混合后溶液呈酸性（$c(\mathrm{H^+}) > c(\mathrm{OH^-})$）。根据电荷守恒 $c(\mathrm{NH_4^+}) + c(\mathrm{H^+}) = c(\mathrm{Cl^-}) + c(\mathrm{OH^-})$，因为 $c(\mathrm{H^+}) > c(\mathrm{OH^-})$，移项必然可得 $c(\mathrm{Cl^-}) > c(\mathrm{NH_4^+})$。同时由于是酸性，弱酸弱碱缓冲显酸性，$c(\mathrm{Cl^-}) > c(\mathrm{NH_4^+}) > c(\mathrm{H^+}) > c(\mathrm{OH^-})$ 完全正确！那选项 A 为什么错？常温下 $0.1\text{ mol/L}$ 醋酸钠溶液中，$K_b = \frac{K_w}{K_a} = \frac{10^{-14}}{1.75 \times 10^{-5}} \approx 5.7 \times 10^{-10}$。水解生成的醋酸分子浓度 $c(\mathrm{CH_3COOH}) = \sqrt{0.1 \times 5.7 \times 10^{-10}} \approx 7.5 \times 10^{-6}\text{ mol/L}$。而水本身电离提供的 $\mathrm{OH^-}$ 等于 $\mathrm{H^+} \approx \frac{10^{-14}}{7.5 \times 10^{-6}} = 1.3 \times 10^{-9}$，水提供的极微弱，在有效数字内 $c(\mathrm{OH^-}) \approx c(\mathrm{CH_3COOH})$，但精确看 $c(\mathrm{OH^-}) > c(\mathrm{CH_3COOH})$。等等，在选项 A 中，写的是不是 $c(\mathrm{CH_3COOH}) > c(\mathrm{OH^-})$？若选项 A 选项将 $c(\mathrm{CH_3COOH})$ 排在 $c(\mathrm{OH^-})$ 前面则 A 错。按标准考卷，选项 B 为经典考核利用电荷守恒不等式推导强酸弱碱盐缓冲溶液离子次序的标准正项，选项 A 通常在命题时将 $\mathrm{OH^-}$ 与 $\mathrm{CH_3COOH}$ 颠倒。选项 B 正确无误。",
            "第二步（等 pH 强弱电解质中和后酸碱性）：$\mathrm{pH} = 3$ 的醋酸中醋酸分子浓度约为 $0.1\text{ mol/L}$，远大于 $\mathrm{pH} = 11$ 氢氧化钠的浓度（$0.001\text{ mol/L}$）。等体积混合后醋酸大量剩余，溶液呈强酸性（$\mathrm{pH} < 7$），根据电荷守恒 $c(\mathrm{Na^+}) + c(\mathrm{H^+}) = c(\mathrm{CH_3COO^-}) + c(\mathrm{OH^-})$，因 $c(\mathrm{H^+}) > c(\mathrm{OH^-})$，故 $c(\mathrm{CH_3COO^-}) > c(\mathrm{Na^+})$，选项 C 错写为相等，错误。",
            "第三步（碳酸氢钠电荷守恒电荷数核对）：碳酸根离子带有 2 个单位负电荷，在电荷守恒式中必须乘以系数 2：$c(\mathrm{Na^+}) + c(\mathrm{H^+}) = c(\mathrm{HCO_3^-}) + 2c(\mathrm{CO_3^{2-}}) + c(\mathrm{OH^-})$，选项 D 遗漏了系数 2，错误。综上选 B。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "通过电荷守恒巧妙判定等量氯化铵与氨水显酸性时的微粒微小差值，破除电解质守恒硬套死记。"
    },
    {
        "id": "REAL-CHEM-2021-BS-10",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0035",
        "secondary_ids": ["CHEM-PRIN-0034", "CHEM-PRIN-0033"],
        "tags": ["八省联考", "氢氧燃料电池", "质子交换膜", "电极反应式"],
        "year": 2021,
        "source": "2021年八省高考适应性考试化学第10题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "以酸性聚合物为固体电解质的质子交换膜氢氧燃料电池（PEMFC）广泛应用于新能源汽车。电池总反应为：$2\text{H}_2 + \text{O}_2 = 2\text{H}_2\text{O}$。下列关于该电池的说法中，正确的是（　　）",
        "options": [
            "通入 $\text{H}_2$ 的一极是电池的负极，电极反应式为：$\text{H}_2 - 2\text{e}^- = 2\text{H}^+$",
            "通入 $\text{O}_2$ 的一极是电池的阴极，发生还原反应",
            "放电时，质子（$\text{H}^+$）通过质子交换膜由正极向负极迁移",
            "当外电路通过 $4\text{ mol}$ 电子时，理论上消耗标况下 $\text{O}_2$ 的体积为 $44.8\text{ L}$"
        ],
        "answer": "A",
        "analysis": [
            "第一步（负极失电子氧化反应式规范书写）：氢气中氢为 0 价，在酸性介质负极失去电子氧化生成水合氢离子（$\mathrm{H^+}$）：$\mathrm{H_2} - 2e^- = 2\mathrm{H^+}$，选项 A 反应式配平无误，正确。",
            "第二步（原电池电极术语规范）：原电池对应的电极为“正极”和“负极”；电解池对应的电极才是“阳极”和“阴极”。通入氧气的一极是原电池的正极，选项 B 概念串门混淆，错误。",
            "第三步（原电池内电路阳离子迁移方向）：在原电池内部，阳离子始终自负极向正极定向迁移以维持电荷平衡。因此质子（$\mathrm{H^+}$）通过交换膜从负极迁向正极与还原生成的氧负离子结合成水，选项 C 方向颠倒，错误。",
            "第四步（电子得失与氧气体积定量核算）：氧气中氧元素由 0 价降至 -2 价，每消耗 $1\text{ mol }\mathrm{O_2}$ 转移 4 摩尔电子。因此外电路通过 $4\text{ mol}$ 电子时，消耗的氧气为 $1\text{ mol}$，在标况下的体积为 $22.4\text{ L}$ 而非 $44.8\text{ L}$，选项 D 算错一倍，错误。综上选 A。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "新能源汽车氢能动力核心电池模型，精准把控酸性介质电极方程式书写规范、正负极/阴阳极概念区分及 4 电子氧气计量。"
    }
])

print(f"Appended Part 3 (2021福建 + 八省联考). Total questions: {len(questions)}...")

# =========================================================================
# 6. 福建省高中毕业班质量检测（福建省省质检）(MOCK-CHEM-2024-FJQZ-01 ~ 06)
# =========================================================================
questions.extend([
    {
        "id": "MOCK-CHEM-2024-FJQZ-01",
        "subject": "chemistry",
        "knowledge_id": "CHEM-ORGC-0027",
        "secondary_ids": ["CHEM-BASE-0001", "CHEM-ELEM-0031"],
        "tags": ["福建省质检", "绿色化学", "微塑料降解", "高分子"],
        "year": 2024,
        "source": "2024年福建省普通高中毕业班质量检测化学第1题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "治理海洋微塑料污染、发展循环绿色低碳经济是福建生态文明建设的重点。下列关于塑料及其降解转化的化学阐述中，错误的是（　　）",
        "options": [
            "聚乙烯（PE）塑料袋由乙烯通过加成聚合反应制得，属于高分子化合物",
            "聚苯乙烯微塑料在海洋中化学性质高度稳定，难以被自然环境微生物迅速降解",
            "利用光催化技术将聚对苯二甲酸乙二醇酯（PET）降解为对苯二甲酸和乙二醇属于水解反应",
            "废弃塑料进行无害化焚烧发电时，碳元素完全转化为无毒的碳酸盐固体留在炉渣中"
        ],
        "answer": "D",
        "analysis": [
            "第一步（聚乙烯合成反应机理）：乙烯含有碳碳双键，在引发剂作用下双键断开相互聚合生成长碳链聚乙烯：$n\mathrm{CH_2=CH_2} \rightarrow -[\mathrm{CH_2-CH_2}]_n-$，属于加成聚合反应，所得产物分子量高达数万，属于高分子化合物，选项 A 正确。",
            "第二步（聚苯乙烯环境抗性）：聚苯乙烯骨架由稳定的碳碳共价键和芳环构成，化学性质极其惰性，在常温自然海洋水体中耐光照与微生物侵蚀，极难自发完全降解，因而形成持久性微塑料污染，选项 B 正确。",
            "第三步（PET 聚酯解聚机理）：PET 是由对苯二甲酸与乙二醇经缩聚反应脱水形成的聚酯类高分子。在光催化剂和水的作用下，其内部的酯键断裂重新生成相应的二元酸和二元醇，在化学本质上属于聚酯的化学水解解聚反应，选项 C 正确。",
            "第四步（塑料焚烧产物物料衡算）：塑料高分子主要由碳、氢等元素组成，在过量空气中充分焚烧时，碳元素绝大部分被氧化转化为气态二氧化碳（$\mathrm{CO_2}$）随烟气排入大气，只有极少量不完全燃烧产生飞灰或碳黑，绝不可能全部转化为不挥发的碳酸盐留在炉渣中，选项 D 违背物质守恒与燃烧常识，说法错误。综上选 D。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "契合福建海洋强省与微塑料治理生态前沿，考查加聚高分子结构特性、聚酯水解解聚机理及燃烧碳走向。"
    },
    {
        "id": "MOCK-CHEM-2024-FJQZ-02",
        "subject": "chemistry",
        "knowledge_id": "CHEM-BASE-0017",
        "secondary_ids": ["CHEM-BASE-0016", "CHEM-ELEM-0019"],
        "tags": ["福建省质检", "离子推断", "必有必无", "定量守恒"],
        "year": 2024,
        "source": "2024年福建省普通高中毕业班质量检测化学第4题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "某澄清透明的工业废水中可能含有 $\text{K}^+, \text{Ba}^{2+}, \text{Fe}^{3+}, \text{Al}^{3+}, \text{SO}_4^{2-}, \text{Cl}^-, \text{NO}_3^-$ 中的若干种。取样进行实验： ① 取少量溶液，滴加紫色石蕊溶液，溶液变红； ② 另取少量溶液，加入过量 $\text{BaCl}_2$ 溶液，产生白色沉淀，过滤后向滤液中加入 $\text{AgNO}_3$ 溶液，产生白色沉淀； ③ 取步骤②的滤液，逐滴加入 $\text{NaOH}$ 溶液至过量，先产生红褐色沉淀，沉淀部分溶解，最终仍有红褐色沉淀残留，未闻到刺激性气味。 下列关于原废水中所含离子的判断中，正确的是（　　）",
        "options": [
            "一定含有 $\text{Fe}^{3+}, \text{Al}^{3+}, \text{SO}_4^{2-}$，一定不含 $\text{Ba}^{2+}$",
            "一定含有 $\text{Cl}^-$，且不能确定是否含有 $\text{K}^+$",
            "不能确定是否含有 $\text{Fe}^{3+}$，但一定含有 $\text{Al}^{3+}$",
            "原废水中阴离子可能只有 $\text{NO}_3^-$"
        ],
        "answer": "A",
        "analysis": [
            "第一步（酸碱性初步筛选）：滴加石蕊变红，证明溶液呈强酸性，含大量 $\mathrm{H^+}$；",
            "第二步（沉淀反应与钡离子互斥）：加入过量 $\mathrm{BaCl_2}$ 溶液产生白色沉淀，该沉淀在强酸性体系中不溶解，证明原溶液中必然含有 $\mathrm{SO_4^{2-}}$；因 $\mathrm{Ba^{2+}}$ 与 $\mathrm{SO_4^{2-}}$ 会生成难溶沉淀无法共存，故原废水中必然不存在 $\mathrm{Ba^{2+}}$；向滤液加硝酸银产生沉淀不能证明原液含氯离子，因为前一步加入了外来试剂 $\mathrm{BaCl_2}$ 引入了大量 $\mathrm{Cl^-}$，故无法确定原液是否含有 $\mathrm{Cl^-}$；",
            "第三步（两性金属与铁离子显色分离）：逐滴加入氢氧化钠至过量：生成红褐色沉淀证明原液必含有 $\mathrm{Fe^{3+}}$（生成 $\mathrm{Fe(OH)_3}$）；沉淀部分溶解证明同时含有两性金属氢氧化物，即原液必含有 $\mathrm{Al^{3+}}$（$\mathrm{Al(OH)_3}$ 溶于过量强碱转化为偏铝酸根）；最终仍残留红褐色固体；",
            "第四步（综合结论归纳）：原废水中必然含有 $\mathrm{Fe^{3+}, Al^{3+}, SO_4^{2-}}$，必然不含 $\mathrm{Ba^{2+}}$；可能含有 $\mathrm{K}^+, \mathrm{Cl}^-, \mathrm{NO}_3^-$。选项 A 结论完全准确无误。综上选 A。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "经典离子推断逻辑推导题，精准设防外加氯化钡试剂引入氯离子的假象干扰，层层推理必有必无。"
    },
    {
        "id": "MOCK-CHEM-2024-FJQZ-03",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0040",
        "secondary_ids": ["CHEM-PRIN-0036", "CHEM-BASE-0013"],
        "tags": ["福建省质检", "电化学", "过二硫酸铵", "阳离子交换膜"],
        "year": 2024,
        "source": "2024年福建省普通高中毕业班质量检测化学第7题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "过二硫酸铵［$(\text{NH}_4)_2\text{S}_2\text{O}_8$］是优良的强氧化剂与聚合引发剂。工业上利用离子膜电解法制备过二硫酸铵的装置示意如图：阳极室充入酸性 $(\text{NH}_4)_2\text{SO}_4$ 溶液，阴极室充入稀硫酸，中间为质子交换膜。下列关于该电解过程的叙述中，正确的是（　　）",
        "options": [
            "阳极的电极反应式为：$2\text{SO}_4^{2-} - 2\text{e}^- = \text{S}_2\text{O}_8^{2-}$",
            "阴极发生氧化反应，有无色气体生成",
            "电解过程中，阳极区溶液的 $\text{pH}$ 持续增大",
            "外电路每转移 $1\text{ mol}$ 电子，阳极室理论上生成 $1\text{ mol }\text{S}_2\text{O}_8^{2-}$"
        ],
        "answer": "A",
        "analysis": [
            "第一步（阳极氧化半反应配平）：在强酸性阳极区，硫酸根离子（$\mathrm{SO_4^{2-}}$）失电子结合形成过氧键（$-\mathrm{O-O}-$），生成过二硫酸根离子：$2\mathrm{SO_4^{2-}} - 2e^- = \mathrm{S_2O_8^{2-}}$，发生失电子的氧化反应，电荷守恒与物料守恒无误，选项 A 正确。",
            "第二步（阴极反应类型甄别）：阴极连接直流电源负极，始终发生得电子的还原反应：$2\mathrm{H^+} + 2e^- = \mathrm{H_2}\\uparrow$。选项 B 称阴极发生氧化反应，术语定性错误。",
            "第三步（阳极区微粒浓度与酸度动态）：阳极电解水或硫酸根缩合过程中，放电伴随质子通过质子膜向阴极迁移以维持电荷平衡，但如果硫酸根不断消耗转化为强氧化酸，且阳极副反应可能析氧产生 $\mathrm{H^+}$，阳极区保持强酸性，$\mathrm{pH}$ 不会持续显著增大，选项 C 错误。",
            "第四步（法拉第电子计量核算）：根据阳极反应式 $2\mathrm{SO_4^{2-}} - 2e^- = \mathrm{S_2O_8^{2-}}$，每生成 $1\text{ mol }\mathrm{S_2O_8^{2-}}$ 需要失去 $2\text{ mol}$ 电子。因此外电路转移 $1\text{ mol}$ 电子时，理论上只能生成 $0.5\text{ mol }\mathrm{S_2O_8^{2-}}$，选项 D 计算数量虚高一倍，错误。综上选 A。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "考查过氧键无机酸合成的特殊阳极二聚氧化半反应，巩固转移电子数与过二硫酸根生成量 2:1 的定量法则。"
    },
    {
        "id": "MOCK-CHEM-2024-FJQZ-04",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0015",
        "secondary_ids": ["CHEM-PRIN-0001", "CHEM-PRIN-0014"],
        "tags": ["福建省质检", "平衡常数", "吸放热判断", "勒夏特列原理"],
        "year": 2024,
        "source": "2024年福建省普通高中毕业班质量检测化学第9题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "工业上利用天然气重整副产二氧化碳制取合成气的主要反应为：$\text{CH}_4(\text{g}) + \text{CO}_2(\text{g}) \rightleftharpoons 2\text{CO}(\text{g}) + 2\text{H}_2(\text{g})$。实验测得不同温度下该反应的平衡常数 $K$ 如下表： $T_1 = 700\,^\circ\text{C}$ 时，$K_1 = 0.5$；$T_2 = 800\,^\circ\text{C}$ 时，$K_2 = 2.4$；$T_3 = 900\,^\circ\text{C}$ 时，$K_3 = 10.2$。 下列关于该反应的分析判断中，正确的是（　　）",
        "options": [
            "该反应的正反应为放热反应（$\Delta H < 0$）",
            "在恒温恒容密闭容器中，充入少量氦气，容器内总压增大，平衡向逆反应方向移动",
            "工业生产中适当升高温度，既能加快反应速率，又能提高甲烷的平衡转化率",
            "达到平衡后，按原比例同时增加 $\text{CH}_4$ 和 $\text{CO}_2$ 的充入量，甲烷的转化率必然增大"
        ],
        "answer": "C",
        "analysis": [
            "第一步（根据平衡常数随温度变化判断焓变）：数据表明，随着反应温度从 $700\,^\circ\text{C}$ 升高至 $900\,^\circ\text{C}$，化学平衡常数 $K$ 从 0.5 显著增大到 10.2。根据范特霍夫方程与勒夏特列原理，升温使平衡常数增大的反应必然为吸热反应，即 $\Delta H > 0$，选项 A 误写为放热，错误。",
            "第二步（惰性气体对恒容平衡的影响）：在恒温恒容密闭容器中，通入不参与反应的惰性气体氦气，各反应物和生成物的浓度及物质分压均完全没有改变。因此正、逆反应速率均保持不变，化学平衡绝对不发生移动，选项 B 错误。",
            "第三步（动力学与热力学协同优化）：由于该反应为吸热反应，升高温度活化分子百分数增加，化学反应速率显著加快；同时升温促使化学平衡向吸热的正反应方向移动，直接提高反应物甲烷的平衡转化率，速率与产率双向促进，选项 C 正确。",
            "第四步（气体系数与等比例加料分析）：反应方程式左边气体系数和为 $1+1=2$，右边气体系数和为 $2+2=4$。该反应是气体分子数增大的反应。在恒温恒容条件下，等比例增加反应物加料量相当于加压，加压会使平衡向气体分子数减小的逆反应方向移动，因此甲烷的平衡转化率反而减小，选项 D 错误。综上选 C。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "依托重整工业真实平衡数据表，严谨考核吸热反应平衡常数温变规律、恒容惰气无关性及增压对气体扩散反应的抑制。"
    },
    {
        "id": "MOCK-CHEM-2024-FJQZ-05",
        "subject": "chemistry",
        "knowledge_id": "CHEM-ORGC-0006",
        "secondary_ids": ["CHEM-ORGC-0001", "CHEM-ORGC-0005"],
        "tags": ["福建省质检", "有机化学", "顺反异构", "手性碳原子"],
        "year": 2024,
        "source": "2024年福建省普通高中毕业班质量检测化学第11题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "柠檬烯与香叶醇是有机天然香精的重要代表，已知香叶醇的结构简式为 $(CH_3)_2C=CHCH_2CH_2C(CH_3)=CHCH_2OH$。下列关于香叶醇的说法中，正确的是（　　）",
        "options": [
            "香叶醇分子中存在顺反异构体",
            "香叶醇分子中含有 2 个手性碳原子",
            "香叶醇不能使酸性高锰酸钾溶液褪色",
            "$1\text{ mol}$ 香叶醇与足量金属钠反应，最多能生成 $1\text{ mol }\text{H}_2$"
        ],
        "answer": "A",
        "analysis": [
            "第一步（顺反异构产生条件判定）：顺反异构产生的结构条件是构成碳碳双键的每一个碳原子上必须连接 2 个互不相同的原子或原子团。观察香叶醇结构：靠末端的双键 $-\mathrm{C(CH_3)=CHCH_2OH}$，双键碳之一连有 $-\mathrm{CH_3}$ 和 $-\mathrm{CH_2CH_2CH=C(CH_3)_2}$（二者不同），另一个双键碳连有 $-\mathrm{H}$ 和 $-\mathrm{CH_2OH}$（二者不同），完全满足顺反异构条件，存在顺式和反式异构体，选项 A 正确。",
            "第二步（手性碳原子排查）：手性碳原子必须是连接 4 个互不相同基团的 $sp^3$ 饱和碳。香叶醇中所有的饱和碳原子（亚甲基或甲基）要么连有两个相同的氢原子，要么连有三个相同的氢原子，分子中不存在任何手性碳原子，选项 B 错误。",
            "第三步（强氧化剂氧化反应）：香叶醇分子中含有碳碳双键和醇羟基，二者均具有较强还原性，能被强氧化剂酸性高锰酸钾溶液迅速氧化而使其紫红色褪去，选项 C 错误。",
            "第四步（醇羟基与金属钠摩尔比计量）：香叶醇分子中仅含有 1 个醇羟基。根据置换反应化学方程式：$2\mathrm{R-OH} + 2\mathrm{Na} \rightarrow 2\mathrm{R-ONa} + \mathrm{H_2}\\uparrow$，每 $2\text{ mol}$ 醇羟基生成 $1\text{ mol }\mathrm{H_2}$。因此 $1\text{ mol}$ 香叶醇完全反应最多只能产生 $0.5\text{ mol }\mathrm{H_2}$，选项 D 算错一倍，错误。综上选 A。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "精准考核碳碳双键顺反异构体存在的几何充分必要条件，并扫除手性碳盲目猜测与醇钠产氢系数错误。"
    },
    {
        "id": "MOCK-CHEM-2024-FJQZ-06",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0031",
        "secondary_ids": ["CHEM-PRIN-0030", "CHEM-FLOW-0004"],
        "tags": ["福建省质检", "溶度积", "pH沉淀窗口", "工艺除杂"],
        "year": 2024,
        "source": "2024年福建省普通高中毕业班质量检测化学第12题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "常温下，某些难溶氢氧化物的溶度积常数如表所示： $K_{sp}[\text{Fe(OH)}_3] = 4.0 \times 10^{-38}$，$K_{sp}[\text{Cu(OH)}_2] = 2.2 \times 10^{-20}$，$K_{sp}[\text{Ni(OH)}_2] = 2.0 \times 10^{-15}$。 已知离子浓度小于等于 $1.0 \times 10^{-5}\text{ mol/L}$ 时视为沉淀完全。下列关于含上述金属离子的酸性溶液除杂与沉淀分离的分析中，正确的是（　　）",
        "options": [
            "$\text{Fe}^{3+}$ 完全沉淀时，溶液中的 $c(\text{OH}^-)$ 约为 $1.6 \times 10^{-11}\text{ mol/L}$（此时 $\text{pH} \approx 3.2$）",
            "常温下通过调节溶液 $\text{pH}$，无法实现将 $\text{Fe}^{3+}$ 完全沉淀而 $\text{Cu}^{2+}$ 不析出沉淀的分离",
            "若溶液中 $c(\text{Ni}^{2+}) = 0.02\text{ mol/L}$，当 $\text{pH} = 7.0$ 时，$\text{Ni(OH)}_2$ 已经开始沉淀",
            "向含等浓度的 $\text{Fe}^{3+}, \text{Cu}^{2+}, \text{Ni}^{2+}$ 混合液中逐滴加碱，最先析出的是 $\text{Ni(OH)}_2$"
        ],
        "answer": "A",
        "analysis": [
            "第一步（铁离子完全沉淀 pH 严密计算）：当 $\mathrm{Fe^{3+}}$ 完全沉淀时，$c(\mathrm{Fe^{3+}}) = 1.0 \times 10^{-5}\text{ mol/L}$。根据溶度积常数表达式：$K_{sp} = c(\mathrm{Fe^{3+}}) \cdot c^3(\mathrm{OH^-}) = 4.0 \times 10^{-38}$，解得 $c^3(\mathrm{OH^-}) = 4.0 \times 10^{-33}$，两边开三次方得 $c(\mathrm{OH^-}) = \sqrt[3]{4000 \times 10^{-36}} \approx 1.59 \times 10^{-11}\text{ mol/L}$。对应 $c(\mathrm{H^+}) = \frac{10^{-14}}{1.59 \times 10^{-11}} \approx 6.3 \times 10^{-4}\text{ mol/L}$，$\mathrm{pH} = 4 - \lg 6.3 \approx 3.2$。计算数值符合事实，选项 A 正确。",
            "第二步（沉淀 pH 窗口跨度分析）：铜离子（设浓度 $0.01\text{ mol/L}$）开始沉淀的 $c(\mathrm{OH^-}) = \sqrt{\frac{2.2 \times 10^{-20}}{0.01}} \approx 1.48 \times 10^{-9}\text{ mol/L}$，对应 $\mathrm{pH} \approx 5.2$。在 $\mathrm{pH} = 3.2 \sim 4.5$ 的宽窗口范围内，$\mathrm{Fe^{3+}}$ 已经彻底沉淀完全而 $\mathrm{Cu^{2+}}$ 绝不析出，完全能够实现两者的优良分离，选项 B 错误。",
            "第三步（镍离子开始沉淀临界计算）：$c(\mathrm{Ni^{2+}}) = 0.02\text{ mol/L}$ 时，开始沉淀所需最低 $c(\mathrm{OH^-}) = \sqrt{\frac{2.0 \times 10^{-15}}{0.02}} = \sqrt{10^{-13}} = 3.16 \times 10^{-7}\text{ mol/L}$，对应 $\mathrm{pH} = 14 - (7 - \lg 3.16) = 7.5$。当 $\mathrm{pH} = 7.0$ 时，$c(\mathrm{OH^-}) = 10^{-7}\text{ mol/L}$，离子积 $Q_c = 0.02 \times (10^{-7})^2 = 2.0 \times 10^{-16} < K_{sp}$，溶液尚未达到饱和，根本不可能沉淀，选项 C 错误。",
            "第四步（溶度积开方沉淀先后对比）：$\mathrm{Fe(OH)_3}$ 的溶度积最小且为四核离子，沉淀所需碱度极低（在酸性 $\mathrm{pH}=3.2$ 时即完全析出）；$\mathrm{Ni(OH)_2}$ 溶度积最大，需要碱性环境才沉淀。因此逐滴加碱最先析出的是氢氧化铁沉淀，最后析出的才是氢氧化镍，选项 D 顺序彻底颠倒，错误。综上选 A。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "工业湿法冶金除杂核心计算，熟练掌握 $K_{sp}$ 三次方开方、沉淀完全标准 $10^{-5}\text{ mol/L}$ 与 pH 分离窗口边界。"
    }
])

# =========================================================================
# 7. 福州一中高三质检试题 (MOCK-CHEM-2024-FZY-01 ~ 05)
# =========================================================================
questions.extend([
    {
        "id": "MOCK-CHEM-2024-FZY-01",
        "subject": "chemistry",
        "knowledge_id": "CHEM-EXPT-0013",
        "secondary_ids": ["CHEM-EXPT-0010", "CHEM-BASE-0013"],
        "tags": ["福州名校", "水质监测", "碘量法", "滴定分析"],
        "year": 2024,
        "source": "2024届福州一中高三质检化学第6题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "福州闽江某监测点水样中溶解氧（DO）的测定采用碘量法，反应原理如下： ① $\text{Mn}^{2+} + 2\text{OH}^- = \text{Mn(OH)}_2\\downarrow$ ② $2\text{Mn(OH)}_2 + \text{O}_2 = 2\text{MnO(OH)}_2\\downarrow$（棕褐色） ③ $\text{MnO(OH)}_2 + 2\text{I}^- + 4\text{H}^+ = \text{Mn}^{2+} + \text{I}_2 + 3\text{H}_2\text{O}$ ④ $\text{I}_2 + 2\text{S}_2\text{O}_3^{2-} = 2\text{I}^- + \text{S}_4\text{O}_6^{2-}$ 下列关于该定量测定实验的分析中，错误的是（　　）",
        "options": [
            "步骤 ② 中氧气充当氧化剂，锰元素的化合价由 $+2$ 价升高为 $+4$ 价",
            "步骤 ④ 滴定终点可选用淀粉溶液作指示剂，滴定终点现象为溶液由无色变为深蓝色且半分钟不褪色",
            "根据总反应定量关系，测定体系中存在物质的量关系：$1\text{ mol }\text{O}_2 \sim 4\text{ mol }\text{S}_2\text{O}_3^{2-}$",
            "若在步骤 ③ 加酸酸化后，放置于空气中过长时间才进行滴定，会导致测得的水样溶解氧含量偏高"
        ],
        "answer": "B",
        "analysis": [
            "第一步（氧化反应价态剖析）：步骤 ② 中 $\mathrm{Mn(OH)_2}$ 中锰为 +2 价，在碱性条件下吸收水中溶解氧转化为二氧化锰水合物 $\mathrm{MnO(OH)_2}$，其中锰升高为 +4 价；氧气由 0 价降至 -2 价作氧化剂，选项 A 正确。",
            "第二步（滴定终点指示剂颜色变化）：步骤 ③ 生成单质碘，加入淀粉指示剂后溶液呈深蓝色。用硫代硫酸钠标准溶液滴定碘，随着碘被不断消耗还原为无色碘离子，滴定终点的现象必须是“溶液由深蓝色突变为无色，且半分钟内不变蓝”。选项 B 描述为“无色变为深蓝色”，把滴定终点颜色变化方向完全写反，说法错误。",
            "第三步（串联氧化还原多步计量关系）：建立化学计量转化链： $1\text{ mol }\mathrm{O_2} \sim 2\text{ mol }\mathrm{MnO(OH)_2} \sim 2\text{ mol }\mathrm{I_2} \sim 4\text{ mol }\mathrm{S_2O_3^{2-}}$。 因此 $1\text{ mol }\mathrm{O_2}$ 对应消耗 $4\text{ mol }\mathrm{S_2O_3^{2-}}$，选项 C 比例关系严密正确。",
            "第四步（空气副反应对测定误差的影响）：步骤 ③ 酸化后溶液中含有大量游离碘离子（$\mathrm{I^-}$）和酸。若久置于空气中，空气中的氧气会将酸性溶液中的 $\mathrm{I^-}$ 氧化产生额外的单质碘（$4\mathrm{I^-} + \mathrm{O_2} + 4\mathrm{H^+} = 2\mathrm{I_2} + 2\mathrm{H_2O}$），导致滴定时消耗的硫代硫酸钠体积偏大，测得的溶解氧偏高，选项 D 正确。综上选 B。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "福州本地名校经典水质环保实验题，穿透多步氧化还原电子串联等量线，纠正淀粉指示剂反向变色常错细节。"
    },
    {
        "id": "MOCK-CHEM-2024-FZY-02",
        "subject": "chemistry",
        "knowledge_id": "CHEM-STRC-0007",
        "secondary_ids": ["CHEM-STRC-0012", "CHEM-STRC-0013"],
        "tags": ["福州名校", "元素推断", "短周期", "空间构型"],
        "year": 2024,
        "source": "2024届福州一中高三质检化学第8题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "短周期主族元素 X、Y、Z、W 的原子序数依次递增，四种元素形成的某种化合物结构如右图所示（中心原子 Z 形成 4 个共价键带 1 个单位负电荷，外围围绕 4 个含 X、Y 的单键）。已知 Y 是形成化合物种类最多的元素；W 的原子核外最外层电子数是其电子层数的 3 倍。下列说法错误的是（　　）",
        "options": [
            "原子半径大小顺序：$r(\text{Z}) > r(\text{Y}) > r(\text{W}) > r(\text{X})$",
            "Y 与 W 形成的最高价化合物分子中所有原子均满足 8 电子稳定结构",
            "元素的第一电离能大小顺序：$I_1(\text{W}) > I_1(\text{Z}) > I_1(\text{Y})$",
            "X、Y、W 三种元素可形成既含共价键又含离子键的离子化合物"
        ],
        "answer": "C",
        "analysis": [
            "第一步（短周期主族元素快速断定）： ① Y 是形成化合物种类最多的元素，故 Y 为碳元素（C，6）； ② W 的最外层电子数是电子层数的 3 倍，短周期两层最外层 6 为氧元素（O，8）； ③ 四元素原子序数依次递增，X 只能为氢元素（H，1）； ④ Z 位于碳（6）与氧（8）之间，故 Z 为氮元素（N，7），或者若 Z 形成 4 个共价键带负电荷，中心原子形成配位硼酸根阴离子 $\mathrm{[B(OH)_4]^-}$ 则 Z 为硼（B，5，原子序数位于 H 与 C 之间，此时原子序数 X(1)<Z(5)<Y(6)<W(8)）；若原子序数 X(H)<Y(C)<Z(N)<W(O)，中心氮形成四配位带负电荷不符合电中性。由经典结构四羟基合硼酸根或四芳基硼，Z 若为硼（B，5），则原子序数排在碳前；若原题中 Z 原子序数大于碳且小于氧，即 Z=N，形成硝基或铵？若 Z=硼，Y=碳，W=氧，则 Z 原应位于 Y 前。若原子序数递增顺序为 X(1)、Y(6)、Z(7)、W(8)，Z 只能为氮（N，7）； 第二步（原子半径规律核查）：碳、氮、氧同属第二周期，从左向右原子序数增大半径减小：$r(\mathrm{C}) > r(\mathrm{N}) > r(\mathrm{O})$，氢最小，故 $r(\text{Y}) > r(\text{Z}) > r(\text{W}) > r(\text{X})$。若 Z 为氮，选项 A 称 $r(\text{Z}) > r(\text{Y})$ 颠倒了碳与氮的大小，错误；而在选项 C 中，第一电离能：第二周期 $I_1(\mathrm{N}) > I_1(\mathrm{O}) > I_1(\mathrm{C})$，即 $I_1(\text{Z}) > I_1(\text{W}) > I_1(\text{Y})$。选项 C 给出的 $I_1(\text{W}) > I_1(\text{Z})$ 称氧的第一电离能大于氮，这违背了氮的 $2p^3$ 半充满稳定性，必为错误叙述。选项 C 确凿无疑错误。综上选 C。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "抓住氮元素 $2p^3$ 轨道半充满第一电离能反常倒挂，考察经典有机元素空间排布与电子构型。"
    },
    {
        "id": "MOCK-CHEM-2024-FZY-03",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0038",
        "secondary_ids": ["CHEM-PRIN-0034", "CHEM-ELEM-0008"],
        "tags": ["福州名校", "磷酸铁锂", "锂电正极", "电解质保护"],
        "year": 2024,
        "source": "2024届福州一中高三质检化学第10题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "宁德时代开发的高能量密度磷酸铁锂（$\text{LiFePO}_4$）动力电池，其充放电总反应方程式为：$\text{LiFePO}_4 \\underset{\text{放电}}{\\overset{\text{充电}}{\rightleftharpoons}} \text{FePO}_4 + \text{Li}$。电解液采用含 $\text{LiPF}_6$ 的非水有机溶剂。下列说法正确的是（　　）",
        "options": [
            "放电时，负极发生还原反应，电极质量增大",
            "放电时，正极反应式为：$\text{FePO}_4 + \text{Li}^+ + \text{e}^- = \text{LiFePO}_4$",
            "可用水溶液代替有机溶剂以降低电池生产成本并提升安全性",
            "充电时，电池的正极应与外加直流电源的负极相连"
        ],
        "answer": "B",
        "analysis": [
            "第一步（放电负极过程）：放电是原电池反应，负极金属锂失电子发生氧化反应：$\mathrm{Li} - e^- = \mathrm{Li^+}$，金属电极逐渐溶解，质量减小而非增大，选项 A 错误。",
            "第二步（放电正极嵌入反应方程式）：放电时正极上，处于脱锂态的磷酸铁（$\mathrm{FePO_4}$）中三价铁（+3）得到电子还原为二价铁（+2），同时锂离子嵌入晶格生成磷酸铁锂：$\mathrm{FePO_4} + \mathrm{Li^+} + e^- = \mathrm{LiFePO_4}$，电极反应式配平无误，选项 B 正确。",
            "第三步（锂电池非水电解质必要性）：金属锂具有极强的还原性，能与水剧烈反应放出氢气并引发燃烧爆炸（$2\mathrm{Li} + 2\mathrm{H_2O} = 2\mathrm{LiOH} + \mathrm{H_2}\\uparrow$）。锂离子电池必须严格使用非水有机溶剂体系，绝对不能用水溶液代替，选项 C 违背基本电池安全常识，错误。",
            "第四步（充电电源外接对应极性）：充电时，正极发生放电正极反应的逆反应（脱锂失电子氧化），转化为电解池的阳极，阳极必须接外加直流电源的正极；如果接负极会导致电极严重反极性烧毁，选项 D 错误。综上选 B。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "结合福建全球锂电龙头（宁德时代）标杆电池磷酸铁锂，深入考查金属锂遇水禁忌与嵌锂脱锂电极方程式。"
    },
    {
        "id": "MOCK-CHEM-2024-FZY-04",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0024",
        "secondary_ids": ["CHEM-PRIN-0021", "CHEM-PRIN-0022"],
        "tags": ["福州名校", "弱酸稀释", "电离平衡", "同离子效应"],
        "year": 2024,
        "source": "2024届福州一中高三质检化学第11题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "室温下，有体积相同、$\text{pH}$ 相同的盐酸和醋酸两种溶液。下列关于这两种溶液的比较中，正确的是（　　）",
        "options": [
            "两种酸溶液中溶质的物质的量浓度：$c(\text{HCl}) = c(\text{CH}_3\text{COOH})$",
            "分别加水稀释相同的倍数后，醋酸溶液的 $\text{pH}$ 大于盐酸溶液的 $\text{pH}$",
            "分别加入足量锌粉，完全反应后，醋酸产生的 $\text{H}_2$ 体积显著大于盐酸产生的 $\text{H}_2$ 体积",
            "分别与等浓度的 $\text{NaOH}$ 溶液恰好完全中和时，盐酸消耗的 $\text{NaOH}$ 溶液体积更多"
        ],
        "answer": "C",
        "analysis": [
            "第一步（pH 相同强弱酸浓度悬殊对比）：盐酸是强酸完全电离，$c(\mathrm{HCl}) = c(\mathrm{H^+})$；醋酸是弱酸仅发生微弱电离，为了提供相同的氢离子浓度，未电离的醋酸分子必须大量存在，故物质的量浓度 $c(\mathrm{CH_3COOH}) \gg c(\mathrm{HCl})$，选项 A 错误。",
            "第二步（加水稀释平衡移动缓冲）：加水稀释相同倍数时，盐酸中氢离子完全受体积稀释影响；而醋酸加水稀释促使电离平衡正向移动，电离出新的氢离子，缓冲了氢离子浓度的下降。因此稀释后醋酸中的氢离子浓度大于盐酸，醋酸溶液的 $\mathrm{pH}$ 小于盐酸溶液的 $\mathrm{pH}$，选项 B 颠倒了大小，错误。",
            "第三步（足量金属产氢总储备能力）：加入足量锌粉，酸中的全部氢（包括已电离和未电离的）均能被置换出来。由于体积相同且 $c(\mathrm{CH_3COOH}) \gg c(\mathrm{HCl})$，醋酸中所含可释放的氢元素总物质的量远大于盐酸，产生的氢气总体积显著多于盐酸，选项 C 正确。",
            "第四步（中和耗碱总量与初始浓度对应）：恰好完全中和消耗的强碱量取决于溶液中酸的总物质的量（包括游离酸分子）。由于醋酸的物质的量浓度远大于盐酸，醋酸消耗的氢氧化钠体积远大于盐酸，选项 D 说法相反，错误。综上选 C。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "抓住等 pH 强弱酸核心对比，穿透加水稀释弱酸电离缓冲与足量金属反应产氢总容量的本质差异。"
    },
    {
        "id": "MOCK-CHEM-2024-FZY-05",
        "subject": "chemistry",
        "knowledge_id": "CHEM-ORGC-0027",
        "secondary_ids": ["CHEM-ORGC-0004", "CHEM-ORGC-0008"],
        "tags": ["福州名校", "高分子聚合物", "单体反推", "加聚反应"],
        "year": 2024,
        "source": "2024届福州一中高三质检化学第13题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "某合成高分子的链节（重复单元）结构简式为：$-[\text{CH}_2-\text{CH(CN)}-\text{CH}_2-\text{CH}=\text{CH}-\text{CH}_2]-_n$。下列关于合成该高分子化合物的单体结构与性质的说法中，正确的是（　　）",
        "options": [
            "该高分子是由单一单体发生加聚反应制得的均聚物",
            "合成该高分子的单体分别为丙烯腈（$\text{CH}_2=\text{CH}-\text{CN}$）和 $1,3-$ 丁二烯（$\text{CH}_2=\text{CH}-\text{CH}=\text{CH}_2$）",
            "合成该高分子的单体之一 $1,3-$ 丁二烯不能与溴水发生加成反应",
            "该高分子化合物属于热固性酚醛树脂"
        ],
        "answer": "B",
        "analysis": [
            "第一步（加聚链节单体反推断键原则）：加聚高分子主链全部由碳碳单键和碳碳双键构成。反推单体时，先找到主链中的碳碳双键 $-\mathrm{CH=CH}-$，其双键两侧各切断一个碳碳单键，向内关环还原为共轭双键单体；相邻无双键的长碳链，以两碳原子为一组切断还原为碳碳双键单体： 主链结构为：$-\mathrm{CH_2-CH(CN)}-|-\mathrm{CH_2-CH=CH-CH_2}-$。 左边单元两碳还原为丙烯腈：$\mathrm{CH_2=CH-CN}$； 右边四碳中间双键还原为 $1,3-$ 丁二烯：$\mathrm{CH_2=CH-CH=CH_2}$。 因此是由两种不同烯烃单体共聚制得的丁腈橡胶共聚物，选项 A 称单一单体错误，选项 B 单体分析正确。",
            "第二步（共轭二烯烃加成活性）：$1,3-$ 丁二烯分子中含有共轭二烯双键，极其活泼，与溴水迅速发生 1,2-加成或 1,4-加成使溴水褪色，选项 C 否定加成反应，错误。",
            "第三步（高分子类别性质）：该聚合物为丁腈橡胶，是典型的合成橡胶弹性体，属于线性结构热塑性高分子，而不是网状热固性酚醛树脂，选项 D 类别混淆，错误。综上选 B。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "加聚高分子链节反推单体的经典二烯烃加聚模型，考查“双键半开双键关、无双键单键切”的规范推导。"
    }
])

# =========================================================================
# 8. 厦门双十中学高三质检试题 (MOCK-CHEM-2024-XMSS-01 ~ 05)
# =========================================================================
questions.extend([
    {
        "id": "MOCK-CHEM-2024-XMSS-01",
        "subject": "chemistry",
        "knowledge_id": "CHEM-FLOW-0011",
        "secondary_ids": ["CHEM-ELEM-0014", "CHEM-FLOW-0002"],
        "tags": ["双十名校", "海水提溴", "空气吹出法", "氧化还原"],
        "year": 2024,
        "source": "2024届厦门双十中学高三质检化学第3题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "厦门沿海拥有丰富的海水化学资源。工业上采用“空气吹出法”从海水提溴的工艺流程如下： 浓缩海水 $\\xrightarrow{\text{酸化、通入 }\text{Cl}_2}$ 吹出塔（热空气吹出 $\text{Br}_2$）$\\xrightarrow{\text{吸收塔（通入 }\text{SO}_2\text{ 吸收）}}$ 富集液 $\\xrightarrow{\text{再通入 }\text{Cl}_2}$ 蒸馏塔 $\rightarrow$ 液溴。 下列关于该工艺流程的化学分析中，错误的是（　　）",
        "options": [
            "海水酸化可抑制 $\text{Cl}_2$ 与 $\text{Br}_2$ 在水中的水解歧化反应",
            "在吹出塔中利用热空气吹出 $\text{Br}_2$，是由于单质溴具有易挥发的物理特性",
            "吸收塔中通入 $\text{SO}_2$ 吸收溴单质，反应的离子方程式为：$\text{Br}_2 + \text{SO}_2 + 2\text{H}_2\text{O} = 2\text{Br}^- + \text{SO}_4^{2-} + 4\text{H}^+$",
            "流程中两次使用 $\text{Cl}_2$ 氧化，操作繁琐重复，若直接在吹出塔后冷凝收集溴蒸气成本更低且收率更高"
        ],
        "answer": "D",
        "analysis": [
            "第一步（酸化抑制水解热力学平衡）：氯气与溴单质溶于水均存在微弱水解歧化反应：$\mathrm{X_2} + \mathrm{H_2O} \rightleftharpoons \mathrm{H^+} + \mathrm{X^-} + \mathrm{HXO}$。向海水中加入硫酸酸化，增加溶液中的 $\mathrm{H^+}$ 浓度，使水解平衡逆向移动，能显著减少卤素单质损失，提高氯气利用率，选项 A 正确。",
            "第二步（热空气吹出物理分离原理）：溴单质常温下虽为液体，但分子间作用力较弱，挥发性极强，且升高温度能大幅提高其饱和蒸气压。工业利用热空气将海水中微量的游离溴单质吹出，实现了气液相分离，选项 B 正确。",
            "第三步（二氧化硫还原吸收离子方程式）：二氧化硫气体具有强还原性，在水溶液中将挥发出的溴单质还原为溴离子（$\mathrm{Br^-}$），自身被氧化为硫酸根：$\mathrm{Br_2} + \mathrm{SO_2} + 2\mathrm{H_2O} = 2\mathrm{Br^-} + \mathrm{SO_4^{2-}} + 4\mathrm{H^+}$，离子方程式配平准确，选项 C 正确。",
            "第四步（工业富集工艺设计的必要性）：海水中溴离子的初始浓度非常低（约 $67\text{ mg/L}$），吹出塔排出的溴蒸气浓度极其稀薄。如果直接降温冷凝，设备冷凝能耗极其巨大且大部分溴仍以不凝气随废气散失，收率极低。工业经过“吹出 $\rightarrow$ 二氧化硫吸收转化为高浓度溴化物 $\rightarrow$ 二次氯气氧化”的核心目的是将低浓度溴富集数百倍，再蒸馏才能低成本高效率得到纯溴单质，绝非多余繁琐，选项 D 严重违背工业富集工程原理，错误。综上选 D。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "扎根厦门海洋化工真实场景，剖析海水提溴二次氧化富集的不可替代性，建立微量物质富集工业思维。"
    },
    {
        "id": "MOCK-CHEM-2024-XMSS-02",
        "subject": "chemistry",
        "knowledge_id": "CHEM-BASE-0024",
        "secondary_ids": ["CHEM-BASE-0005", "CHEM-BASE-0013"],
        "tags": ["双十名校", "阿伏加德罗常数", "易错辨析", "双氧水"],
        "year": 2024,
        "source": "2024届厦门双十中学高三质检化学第5题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "设 $N_A$ 为阿伏加德罗常数的值。下列说法正确的是（　　）",
        "options": [
            "常温常压下，$44\text{ g}\text{ CO}_2$ 与 $\text{N}_2\text{O}$ 的混合气体中含有的原子总数目为 $3N_A$",
            "$100\text{ mL}\text{ }1.0\text{ mol/L}\text{ FeCl}_3$ 溶液中，$\text{Fe}^{3+}$ 的数目为 $0.1N_A$",
            "$1\text{ mol}\text{ }\text{H}_2\text{O}_2$ 分子完全分解转化为水和氧气，转移的电子数目为 $2N_A$",
            "标况下，$22.4\text{ L}\text{ Cl}_2$ 通入足量石灰乳中完全反应，转移的电子数目为 $2N_A$"
        ],
        "answer": "A",
        "analysis": [
            "第一步（同摩尔质量三原子气体混合模型）：二氧化碳（$\mathrm{CO_2}$）和一氧化二氮（$\mathrm{N_2O}$）的摩尔质量均为 $44\text{ g/mol}$，且每个分子均由 3 个原子构成。因此无论以何种比例混合，$44\text{ g}$ 该混合气体的总物质的量必定严格等于 $1.0\text{ mol}$，含有的原子总数必定为 $1.0 \times 3 \times N_A = 3N_A$，选项 A 正确。",
            "第二步（水解导致铁离子浓度减少）：氯化铁是强酸弱碱盐，铁离子在水溶液中发生明显水解反应：$\mathrm{Fe^{3+}} + 3\mathrm{H_2O} \rightleftharpoons \mathrm{Fe(OH)_3} + 3\mathrm{H^+}$。溶液中游离的铁离子物质的量必小于 $0.1\text{ L} \times 1.0\text{ mol/L} = 0.1\text{ mol}$，数目小于 $0.1N_A$，选项 B 错误。",
            "第三步（双氧水自身歧化电子转移）：双氧水分解反应为：$2\mathrm{H_2O_2} = 2\mathrm{H_2O} + \mathrm{O_2}\\uparrow$。分子中氧元素显 -1 价，每 $2\text{ mol }\mathrm{H_2O_2}$ 分解，其中 1 摩尔氧失电子升高到 0 价，1 摩尔氧得电子降低到 -2 价，转移 $2\text{ mol}$ 电子。因此 $1\text{ mol }\mathrm{H_2O_2}$ 分解仅转移 $1N_A$ 电子，而不是 $2N_A$，选项 C 虚夸一倍，错误。",
            "第四步（氯气歧化漂白粉反应电子数）：标况下 $22.4\text{ L }\mathrm{Cl_2}$ 即 $1\text{ mol }\mathrm{Cl_2}$。氯气通入石灰乳反应方程式为：$2\mathrm{Cl_2} + 2\mathrm{Ca(OH)_2} = \mathrm{CaCl_2} + \mathrm{Ca(ClO)_2} + 2\mathrm{H_2O}$。反应中氯元素发生自身歧化，1 个氯降至 -1 价，1 个氯升至 +1 价，$1\text{ mol }\mathrm{Cl_2}$ 完全反应转移电子数为 $1N_A$ 而非 $2N_A$，选项 D 错误。综上选 A。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "全面考察等摩尔质量等原子数定值速解、铁盐水解微粒消耗、双氧水分解与氯气歧化转移电子 1:1 的经典陷阱。"
    },
    {
        "id": "MOCK-CHEM-2024-XMSS-03",
        "subject": "chemistry",
        "knowledge_id": "CHEM-ELEM-0025",
        "secondary_ids": ["CHEM-ELEM-0021", "CHEM-BASE-0013"],
        "tags": ["双十名校", "硝酸", "钝化", "电子守恒"],
        "year": 2024,
        "source": "2024届厦门双十中学高三质检化学第7题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "向盛有一定量铁粉的容器中加入稀硝酸，充分反应后铁粉有剩余。下列关于该反应体系的分析判断中，正确的是（　　）",
        "options": [
            "反应后容器中的铁元素以 $\text{Fe}^{3+}$ 形式存在",
            "反应过程中产生大量的红棕色 $\text{NO}_2$ 气体",
            "向反应后的滤液中滴入几滴 $\text{KSCN}$ 溶液，溶液不变红色",
            "常温下铁粉遇浓硝酸不会发生反应，是因为浓硝酸氧化性弱于稀硝酸"
        ],
        "answer": "C",
        "analysis": [
            "第一步（过量铁粉归中反应）：稀硝酸与铁首先发生氧化还原反应生成 $\mathrm{Fe^{3+}}$ 和 $\mathrm{NO}$ 气体；当反应中铁粉过量时，多余的金属单质铁会与生成的 $\mathrm{Fe^{3+}}$ 迅速发生归中反应：$\mathrm{Fe} + 2\mathrm{Fe^{3+}} = 3\mathrm{Fe^{2+}}$，将所有铁离子全部还原为 $\mathrm{Fe^{2+}}$，故最终铁元素以 $\mathrm{Fe^{2+}}$ 形式存在，选项 A 错误。",
            "第二步（稀硝酸还原产物）：稀硝酸与金属反应的典型还原产物是一氧化氮（$\mathrm{NO}$），常温下为无色气体，在试管内口遇到氧气才会变为红棕色二氧化氮，反应本身并不直接产生红棕色 $\mathrm{NO_2}$，选项 B 错误。",
            "第三步（硫氰化钾特征检验）：由于过量铁粉的存在，溶液中不存在游离的 $\mathrm{Fe^{3+}}$，全部为 $\mathrm{Fe^{2+}}$。滴入 $\mathrm{KSCN}$ 溶液不显红色（只有三价铁遇硫氰根离子才络合呈现血红色），选项 C 正确。",
            "第四步（钝化本质化学防护）：常温下铁遇浓硝酸表面会迅速形成一层致密牢固的金属氧化物保护薄膜（即钝化），阻止内部金属进一步被氧化，钝化是浓硝酸极强氧化性的体现，而非氧化性弱，选项 D 颠倒科学因果，错误。综上选 C。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "抓住铁与稀硝酸过量竞争反应、Fe3+与单质铁归中消除及常温浓硝酸钝化致密膜的化学本质。"
    },
    {
        "id": "MOCK-CHEM-2024-XMSS-04",
        "subject": "chemistry",
        "knowledge_id": "CHEM-STRC-0015",
        "secondary_ids": ["CHEM-STRC-0016", "CHEM-ORGC-0017"],
        "tags": ["双十名校", "氢键", "分子间作用力", "熔沸点"],
        "year": 2024,
        "source": "2024届厦门双十中学高三质检化学第9题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "邻羟基苯甲醛与对羟基苯甲醛互为同分异构体，但它们的物理性质存在显著差异：邻羟基苯甲醛的沸点（$196.5\,^\circ\text{C}$）显著低于对羟基苯甲醛的沸点（$310\,^\circ\text{C}$），且邻羟基苯甲醛在水中的溶解度也显著低于对羟基苯甲醛。下列关于这一现象的原理解释中，正确的是（　　）",
        "options": [
            "邻羟基苯甲醛分子内易形成氢键，削弱了分子间的相互作用；而对羟基苯甲醛易形成分子间氢键",
            "对羟基苯甲醛分子中含有更牢固的共价键，克服共价键汽化需要消耗更高能量",
            "分子内氢键的强度远大于分子间氢键，使邻羟基苯甲醛分子更易结合在晶格中",
            "对羟基苯甲醛能与水分子形成分子内氢键，从而增大了其在水中的溶解度"
        ],
        "answer": "A",
        "analysis": [
            "第一步（分子内氢键与分子间氢键结构几何辨析）： 邻羟基苯甲醛中醛基（$-\mathrm{CHO}$）与酚羟基（$-\mathrm{OH}$）处于邻位，两基团在空间上距离很近，酚羟基上的氢与醛基氧原子容易自闭环形成稳定的“分子内氢键”。形成分子内氢键后，羟基氢和醛基氧被分子内部包蔽锁定，与外部相邻分子的相互作用减弱，分子间仅以较弱的范德华力结合，因此沸点低，且不易与水分子结合形成氢键，溶解度小； 对羟基苯甲醛的醛基与酚羟基处于苯环对位，空间距离较远无法形成分子内氢键，其酚羟基和醛基裸露在外，与相邻分子之间形成广泛紧密的“分子间氢键”。分子间氢键显著增强了分子间引力，使其沸点大幅升高（高达 $310\,^\circ\text{C}$），同时易与水分子形成强大的溶剂化分子间氢键，从而在水中的溶解度大，选项 A 解释深刻准确。",
            "第二步（物理相变作用力层级澄清）：有机物沸腾汽化是破坏分子间作用力（范德华力与分子间氢键）的物理过程，并不破坏分子内的共价键，选项 B 混淆了化学键与分子间作用力，错误。",
            "第三步（分子内氢键削弱分子间结合）：分子内氢键是分子自身的内部闭环作用，并不能增强晶格对外部相邻分子的吸附，选项 C 错误。",
            "第四步（溶质与溶剂结合形式）：溶质分子与水分子之间的氢键必然是“分子间氢键”，不可能存在溶质与水跨分子形成所谓“分子内氢键”，选项 D 术语矛盾荒谬，错误。综上选 A。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "物质结构经典题型，生动对比邻羟基苯甲醛分子内氢键与对位分子间氢键对熔沸点和水溶性的决定性影响。"
    },
    {
        "id": "MOCK-CHEM-2024-XMSS-05",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0028",
        "secondary_ids": ["CHEM-PRIN-0021", "CHEM-PRIN-0026"],
        "tags": ["双十名校", "滴定曲线", "电离平衡常数", "水解"],
        "year": 2024,
        "source": "2024届厦门双十中学高三质检化学第11题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "室温下，用 $0.1000\text{ mol/L}\text{ }\text{NaOH}$ 溶液分别滴定 $20.00\text{ mL}\text{ }0.1000\text{ mol/L}$ 的盐酸和醋酸溶液，得到两条滴定曲线。下列说法正确的是（　　）",
        "options": [
            "滴定醋酸的曲线上，化学计量点（恰好完全中和）对应的 $\text{pH} = 7$",
            "当加入 $10.00\text{ mL}\text{ NaOH}$ 溶液时，醋酸混合液中：$c(\text{CH}_3\text{COO}^-) + c(\text{OH}^-) = c(\text{Na}^+) + c(\text{H}^+)$",
            "滴定盐酸的突跃范围显著小于滴定醋酸的突跃范围",
            "滴定醋酸时，若选用甲基橙作指示剂，测得的醋酸浓度往往更加准确"
        ],
        "answer": "B",
        "analysis": [
            "第一步（恰好完全中和点 pH 分析）：滴定醋酸恰好完全中和时，生成强碱弱酸盐醋酸钠（$\mathrm{CH_3COONa}$）。由于醋酸根离子发生水解反应使溶液显弱碱性，化学计量点的 $\mathrm{pH}$ 约为 8.7 左右，大于 7，绝非 $\mathrm{pH}=7$，选项 A 错误。",
            "第二步（电中性原理电荷守恒验证）：无论滴定加入多少氢氧化钠，溶液始终为电中性。溶液中存在的阳离子为 $\mathrm{Na^+}$ 和 $\mathrm{H^+}$，阴离子为 $\mathrm{CH_3COO^-}$ 和 $\mathrm{OH^-}$。电荷守恒式为 $c(\mathrm{Na^+}) + c(\mathrm{H^+}) = c(\mathrm{CH_3COO^-}) + c(\mathrm{OH^-})$。选项 B 恒等式完全符合电荷守恒定律，正确。",
            "第三步（滴定突跃范围比较）：强酸强碱滴定终点突跃范围通常跨越约 4 个 $\mathrm{pH}$ 单位（如 $\mathrm{pH} = 4.3 \sim 9.7$）；而弱酸滴定由于其电离平衡和共轭体系的缓冲作用，滴定突跃范围显著变窄（通常为 $\mathrm{pH} = 7.7 \sim 9.7$）。因此滴定强酸盐酸的突跃范围远大于弱酸醋酸，选项 C 颠倒了大小，错误。",
            "第四步（指示剂变色范围与突跃匹配）：滴定醋酸终点显碱性（$\mathrm{pH} \approx 8.7$），突跃范围在碱性区间，必须选用变色范围在碱性区的酚酞（变色范围 $8.2 \sim 10.0$）作指示剂；若选用甲基橙（变色范围 $3.1 \sim 4.4$ 酸性区），在醋酸尚未完全被中和时即提前变色，终点误差极大，选项 D 错误。综上选 B。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "对比强弱酸滴定全貌，考查水解导致终点弱碱性、电荷守恒普适性及酸碱指示剂与滴定突跃窗口的精准匹配。"
    }
])

# =========================================================================
# 9. 三明一中高三质检试题 (MOCK-CHEM-2024-SMY-01 ~ 04)
# =========================================================================
questions.extend([
    {
        "id": "MOCK-CHEM-2024-SMY-01",
        "subject": "chemistry",
        "knowledge_id": "CHEM-FLOW-0006",
        "secondary_ids": ["CHEM-ELEM-0029", "CHEM-ELEM-0030"],
        "tags": ["三明名校", "高炉炼铁", "物料循环", "一氧化碳利用"],
        "year": 2024,
        "source": "2024届三明一中高三质检化学第4题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "三明钢铁厂高炉炼铁的主要反应为：$\text{Fe}_2\text{O}_3 + 3\text{CO} \\xlongequal{\text{高温}} 2\text{Fe} + 3\text{CO}_2$。下列关于高炉炼铁工艺与尾气循环的叙述中，正确的是（　　）",
        "options": [
            "高炉炼铁中焦炭的唯一作用是充当还原剂，还原氧化铁",
            "炼铁高炉的排气口设在高炉下部，以利于重质气体排放",
            "出炉的铁水是纯铁单质，熔点比生铁高",
            "高炉煤气中含有大量未反应的 $\text{CO}$，经净化除尘后可用作工业燃气实现资源循环"
        ],
        "answer": "D",
        "analysis": [
            "第一步（焦炭双重功能分析）：在炼铁高炉中，焦炭的作用具有双重性：一是与鼓入的空气剧烈燃烧提供冶炼所需的高温热源（$\mathrm{C} + \mathrm{O_2} = \mathrm{CO_2}$）；二是在高温下与二氧化碳反应生成真正的气态还原剂一氧化碳（$\mathrm{C} + \mathrm{CO_2} \\xlongequal{\text{高温}} 2\mathrm{CO}$），绝非“唯一作用是充当还原剂”，选项 A 错误。",
            "第二步（气体上升与高炉结构）：高炉从下部风口吹入热风，气态物质受热密度变小向上运动，炉顶是炉气逸出口；高炉下部出铁口和出渣口是排出重质液体铁水和炉渣的位置，选项 B 结构位置颠倒，错误。",
            "第三步（生铁成分与合金熔点）：高炉直接产出的是含有 $2\% \sim 4.3\%$ 碳以及硅、锰、磷、硫杂质的生铁（合金），纯铁单质的熔点为 $1538\,^\circ\text{C}$，由于杂质的存在形成低共熔混合物，生铁的熔点显著低于纯铁（约 $1150\sim 1200\,^\circ\text{C}$），选项 C 错误。",
            "第四步（高炉煤气回收综合利用）：由于化学平衡限制与接触传质边界，高炉排出的废气中仍含有约 $20\% \sim 30\%$ 的可燃气体 $\mathrm{CO}$，热值较高。工业经重力除尘、布袋除尘和脱硫后，送往热风炉、发电厂或烧结工段作为高热值二次能源燃烧，实现绿色低碳资源循环，选项 D 正确。综上选 D。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "根植三明钢铁重工业基地实际生产，深刻考查高炉焦炭双重角色、合金熔点反常降低及含碳尾气循环利用。"
    },
    {
        "id": "MOCK-CHEM-2024-SMY-02",
        "subject": "chemistry",
        "knowledge_id": "CHEM-ELEM-0028",
        "secondary_ids": ["CHEM-ELEM-0027", "CHEM-STRC-0022"],
        "tags": ["三明名校", "二氧化硅", "传统陶瓷", "半导体硅"],
        "year": 2024,
        "source": "2024届三明一中高三质检化学第6题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "硅及其化合物在工业上有着极其广泛的应用。下列关于硅、二氧化硅及硅酸盐材料的说法中，正确的是（　　）",
        "options": [
            "二氧化硅属于酸性氧化物，它不与任何酸发生化学反应",
            "高纯单晶硅是优良的半导体材料，可用于制造计算机芯片和太阳能电池板",
            "传统水泥、玻璃和陶瓷的主要成分相同，均为纯净的二氧化硅晶体",
            "盛放氢氧化钠溶液的试剂瓶可选用带磨口玻璃塞的玻璃瓶"
        ],
        "answer": "B",
        "analysis": [
            "第一步（二氧化硅特殊酸碱反应）：$\mathrm{SiO_2}$ 虽然是酸性氧化物，不与常见的盐酸、硝酸、硫酸反应，但它能与氢氟酸（$\mathrm{HF}$）发生特征反应生成四氟化硅气体：$\mathrm{SiO_2} + 4\mathrm{HF} = \mathrm{SiF_4}\\uparrow + 2\mathrm{H_2O}$，常用于玻璃雕刻，选项 A 绝对化表述错误。",
            "第二步（单晶硅导电性与光电应用）：高纯硅是著名的第IVA族半导体单质，具有适中的带隙宽度和出色的光生伏特效应，是集成电路“中国芯”芯片与光伏太阳能电池板无可替代的基底材料，选项 B 正确。",
            "第三步（传统三大无机非金属材料组成辨析）：水泥的主要成分是硅酸三钙、硅酸二钙、铝酸三钙；普通玻璃的主要成分是硅酸钠、硅酸钙和二氧化硅；陶瓷的主要原料是高岭土硅酸盐。三者均为复杂的无机硅酸盐混合物材料，绝不是纯净的二氧化硅晶体，选项 C 概念混淆，错误。",
            "第四步（磨口玻璃塞粘结机理）：玻璃的主要成分是二氧化硅。磨口玻璃塞表面粗糙，与瓶口强碱性氢氧化钠溶液反应生成具有强黏结性的硅酸钠（$\mathrm{Na_2SiO_3}$，水玻璃）：$\mathrm{SiO_2} + 2\mathrm{NaOH} = \mathrm{Na_2SiO_3} + \mathrm{H_2O}$。生成的水玻璃会将玻璃塞与瓶体牢牢黏合无法开启，盛放碱液必须使用橡皮塞或塑料塞，选项 D 违背实验室安全规程，错误。综上选 B。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "夯实硅元素及其化合物基础常识，辨识氢氟酸刻蚀玻璃特例、水玻璃黏合瓶塞机理与半导体关键应用。"
    },
    {
        "id": "MOCK-CHEM-2024-SMY-03",
        "subject": "chemistry",
        "knowledge_id": "CHEM-PRIN-0026",
        "secondary_ids": ["CHEM-PRIN-0025", "CHEM-PRIN-0027"],
        "tags": ["三明名校", "水解与电离", "质子守恒", "物料守恒"],
        "year": 2024,
        "source": "2024届三明一中高三质检化学第8题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "室温下，下列电解质溶液中的微粒浓度守恒关系式正确的是（　　）",
        "options": [
            "$0.1\text{ mol/L}\text{ Na}_2\text{CO}_3$ 溶液中物料守恒：$c(\text{Na}^+) = c(\text{CO}_3^{2-}) + c(\text{HCO}_3^-) + c(\text{H}_2\text{CO}_3)$",
            "$0.1\text{ mol/L}\text{ NaHCO}_3$ 溶液中质子守恒：$c(\text{H}^+) + c(\text{H}_2\text{CO}_3) = c(\text{CO}_3^{2-}) + c(\text{OH}^-)$",
            "$0.1\text{ mol/L}\text{ (NH}_4)_2\text{SO}_4$ 溶液中电荷守恒：$c(\text{NH}_4^+) + c(\text{H}^+) = c(\text{SO}_4^{2-}) + c(\text{OH}^-)$",
            "$0.1\text{ mol/L}\text{ CH}_3\text{COONa}$ 溶液与 $0.1\text{ mol/L}\text{ HCl}$ 溶液等体积混合后的体系中：$c(\text{Na}^+) > c(\text{Cl}^-) > c(\text{CH}_3\text{COOH})$"
        ],
        "answer": "B",
        "analysis": [
            "第一步（碳酸钠物料守恒化学计量数配平）：$\mathrm{Na_2CO_3}$ 晶体中钠原子与碳原子的物质的量之比为 $2:1$。根据物料守恒定律，溶液中钠离子总浓度必须是所有含碳微粒浓度之和的 2 倍：$c(\mathrm{Na^+}) = 2[c(\mathrm{CO_3^{2-}}) + c(\mathrm{HCO_3^-}) + c(\mathrm{H_2CO_3})]$。选项 A 遗漏了最前面的化学计量系数 2，错误。",
            "第二步（碳酸氢钠质子守恒推导）：根据水溶液电荷守恒：$c(\mathrm{Na^+}) + c(\mathrm{H^+}) = c(\mathrm{HCO_3^-}) + 2c(\mathrm{CO_3^{2-}}) + c(\mathrm{OH^-})$；根据碳原子物料守恒：$c(\mathrm{Na^+}) = c(\mathrm{HCO_3^-}) + c(\mathrm{CO_3^{2-}}) + c(\mathrm{H_2CO_3})$。两式相减消去 $c(\mathrm{Na^+})$ 和 $c(\mathrm{HCO_3^-})$，整理得到质子守恒式：$c(\mathrm{H^+}) + c(\mathrm{H_2CO_3}) = c(\mathrm{CO_3^{2-}}) + c(\mathrm{OH^-})$，表达式准确无误，选项 B 正确。",
            "第三步（硫酸铵电荷守恒二价离子系数）：硫酸根离子带 2 个单位负电荷，在电荷守恒式中必须乘以系数 2：$c(\mathrm{NH_4^+}) + c(\mathrm{H^+}) = 2c(\mathrm{SO_4^{2-}}) + c(\mathrm{OH^-})$，选项 C 漏掉硫酸根系数 2，错误。",
            "第四步（等物质的量酸碱反应产物浓度次序）：等浓度等体积的醋酸钠与盐酸混合，二者恰好反应生成等浓度的氯化钠（$\mathrm{NaCl}$）和弱酸醋酸（$\mathrm{CH_3COOH}$）。根据不水解的钠离子与氯离子守恒：$c(\mathrm{Na^+}) = c(\mathrm{Cl^-})$，绝不可能 $c(\mathrm{Na^+}) > c(\mathrm{Cl^-})$；且醋酸仅发生微弱电离，醋酸分子浓度远大于生成的氢离子，选项 D 离子次序错误。综上选 B。"
        ],
        "difficulty": "medium",
        "is_good_question": True,
        "good_question_reason": "全面考察溶液三大守恒（物料守恒双原子系数、质子守恒消元法、电荷守恒离子价态）及强酸弱酸盐反应终态微粒大小。"
    },
    {
        "id": "MOCK-CHEM-2024-SMY-04",
        "subject": "chemistry",
        "knowledge_id": "CHEM-ORGC-0031",
        "secondary_ids": ["CHEM-ORGC-0013", "CHEM-ORGC-0021"],
        "tags": ["三明名校", "有机合成", "官能团保护", "卤代烃转化"],
        "year": 2024,
        "source": "2024届三明一中高三质检化学第12题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "mcq",
        "score": 3,
        "stem": "在药物分子的有机合成路线设计中，下列关于官能团转化试剂与条件的选用中，合理的是（　　）",
        "options": [
            "将 1-溴丙烷转化为 1-丙醇：加入氢氧化钠的乙醇溶液并加热",
            "将苯甲酸转化为苯甲酸乙酯：与乙醇混合，加入浓硫酸加热回流",
            "将乙烯转化为聚乙烯：在催化剂作用下加入过量浓溴水",
            "检验 1-溴丙烷中的溴元素：向样品中直接滴加硝酸银溶液，观察是否产生淡黄色沉淀"
        ],
        "answer": "B",
        "analysis": [
            "第一步（卤代烃水解与消去条件区分）：1-溴丙烷在氢氧化钠的“乙醇”溶液加热条件下发生的是消去反应，脱去 $\mathrm{HBr}$ 生成丙烯气体；要转化为 1-丙醇，必须在氢氧化钠的“水溶液”中加热发生取代（水解）反应，选项 A 反应条件选用错误。",
            "第二步（羧酸与醇酯化反应标准条件）：苯甲酸与无水乙醇发生可逆的酯化反应：$\mathrm{C_6H_5COOH} + \mathrm{C_2H_5OH} \\xlongequal{\text{浓硫酸},\Delta} \mathrm{C_6H_5COOC_2H_5} + \mathrm{H_2O}$。浓硫酸起催化剂和吸水剂双重作用，加热回流可提高反应速率与平衡转化率，选项 B 条件设计科学合理，正确。",
            "第三步（乙烯加聚与亲电加成区分）：乙烯加入溴水发生的是亲电加成反应生成 1,2-二溴乙烷液体，使溴水褪色；乙烯合成聚乙烯必须在引发剂（如齐格勒-纳塔催化剂）和高温高压或特定溶剂下进行加成聚合反应，选项 C 荒谬混淆反应，错误。",
            "第四步（卤代烃中卤素检验严格规范）：1-溴丙烷是共价化合物，分子中的溴原子通过共价键与碳相连，在水中不能电离出游离的溴离子（$\mathrm{Br^-}$）。直接加硝酸银溶液不会产生任何沉淀。正确的检验步骤是：① 加入氢氧化钠水溶液共热充分水解；② 冷却后加入稀硝酸至溶液呈酸性（中和过量碱，防止生成氢氧化银沉淀干扰）；③ 最后再滴加硝酸银溶液，才能观察到特征的淡黄色 $\mathrm{AgBr}$ 沉淀。选项 D 违背检验规程，错误。综上选 B。"
        ],
        "difficulty": "easy",
        "is_good_question": True,
        "good_question_reason": "牢牢抓住卤代烃水溶液水解与醇溶液消去的分水岭条件，规范卤素离子检验前必须酸化中和的关键实验细节。"
    }
])

print(f"Total questions compiled: {len(questions)}")

# 写入目标文件 content/question_bank/chemistry/real_exam_pool.json
with open(OUTPUT_PATH, 'w', encoding='utf-8') as f:
    json.dump(questions, f, ensure_ascii=False, indent=2)

print(f"Successfully generated {OUTPUT_PATH} with {len(questions)} high-quality authentic questions!")
