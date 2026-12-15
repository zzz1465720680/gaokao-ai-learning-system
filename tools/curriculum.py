# -*- coding: utf-8 -*-
"""
curriculum.py — 高考英语 AI 长期学习系统 · 课程唯一数据源（Single Source of Truth）

本文件是整个系统的"课程内容层"。它只描述：
  · 考试结构（Evidence，可核验）
  · Knowledge Map（模块 → Category → Topic → Skill → Sub-skill）
  · Master Plan v1.0（Phase → Module → Unit）
  · 每个 Unit 的每日任务计划（dayPlan）

它不描述任何 UI，也不描述任何学生数据。
build_plan.py 读取本文件，生成：
  · js/data/course.js      课程数据（Knowledge Map + Master Plan）
  · js/data/dailyPlans.js  260+ 天 Daily Plan

改课程 = 改本文件后重新运行 build_plan.py，网页 UI 无需改动。

--------------------------------------------------------------------------
信息来源（Evidence）
--------------------------------------------------------------------------
[E1] 2026-2027 学年福州市高三年级适应性练习·英语（2026年8月，福州市）
     —— 试卷本体核验：全卷满分 150 分，考试时间 120 分钟；
        第一部分 听力 共两节 满分 30 分（第一节 5 题 × 1.5 = 7.5；第二节 15 题 × 1.5 = 22.5）；
        题号核验：第 35 题为阅读理解第一节末题 → 阅读第一节 15 题（21–35）。
     来源文件：本地试卷文件（公开版已省略本机路径）
[E2] 《2027高考英语考点手册与执行计划》（新课标 I 卷 · 自主备考版）
     —— 分值与模块划分与 [E1] 一致：听力30 / 阅读37.5 / 七选五12.5 / 完形15 / 语法填空15 / 应用文15 / 续写25 = 150
[E3] 《2027高考英语执行计划表.xlsx》—— 38 周节奏规划与重点题型训练安排
[E4] 用户自有《02 标准版FREE高考英语700基础词汇表.pdf》—— 词汇一轮主教材

未标注 UNVERIFIED 的政策类结论均为「按试卷本体结构核验」；
凡涉及"2027 年是否有新政"的推测，一律标注 UNVERIFIED（本机无网络，无法联网核实官方文件）。
--------------------------------------------------------------------------
"""

from datetime import date

# ==========================================================================
# 0. 系统元信息
# ==========================================================================

SYSTEM = {
    "name": "高考英语 AI 长期学习系统",
    "nameEn": "High School English AI Learning System",
    "masterPlanVersion": "v1.0",
    "masterPlanBuiltAt": "2026-09-13",
    "dayOne": date(2026, 9, 13),      # Day 001
    "examDate": date(2027, 6, 8),     # 高考英语 15:00-17:00
    "examTime": "2027-06-08 15:00-17:00",
    "paper": "新课标 I 卷",
    "province": "福建省 · 福州市",
    "examMode": "3+1+2 新高考（英语为全国统考科目，使用新课标 I 卷）",
    "totalScore": 150,
    "durationMin": 120,
}

# 考试结构（Evidence 可核验，供 UI 与测试系统引用）
EXAM_STRUCTURE = [
    {"part": "第一部分 听力", "section": "第一节", "items": 5,  "perItem": 1.5, "score": 7.5,  "module": "G",
     "evidence": "[E1] 试卷核验：每小题 1.5 分，满分 7.5 分"},
    {"part": "第一部分 听力", "section": "第二节", "items": 15, "perItem": 1.5, "score": 22.5, "module": "G",
     "evidence": "[E1] 试卷核验：共 15 小题，每小题 1.5 分，满分 22.5 分"},
    {"part": "第二部分 阅读理解", "section": "第一节（A–D 篇）", "items": 15, "perItem": 2.5, "score": 37.5, "module": "C",
     "evidence": "[E1] 题号核验：第 35 题为阅读第一节末题 → 21–35 共 15 题"},
    {"part": "第二部分 阅读理解", "section": "第二节 七选五", "items": 5, "perItem": 2.5, "score": 12.5, "module": "C",
     "evidence": "[E2] 与手册一致（五选五选句填空 5 题）"},
    {"part": "第三部分 语言运用", "section": "第一节 完形填空", "items": 15, "perItem": 1.0, "score": 15, "module": "D",
     "evidence": "[E2] 与手册一致"},
    {"part": "第三部分 语言运用", "section": "第二节 语法填空", "items": 10, "perItem": 1.5, "score": 15, "module": "E",
     "evidence": "[E2] 与手册一致；用户 2027 届考区不考短文改错"},
    {"part": "第四部分 写作", "section": "第一节 应用文写作", "items": 1, "perItem": 15, "score": 15, "module": "F",
     "evidence": "[E2] 与手册一致（约 80 词）"},
    {"part": "第四部分 写作", "section": "第二节 读后续写", "items": 1, "perItem": 25, "score": 25, "module": "F",
     "evidence": "[E2] 与手册一致；用户第二弱项、最大分差来源"},
]

# ==========================================================================
# 1. Knowledge Map（STEP 3）
#    结构：Module → Category → Topic → Skill → Sub-skill
# ==========================================================================

MODULES = [
    {"id": "A", "code": "VOCAB", "name": "Vocabulary",   "nameCn": "词汇",       "color": "#3b82f6"},
    {"id": "B", "code": "GRAM",  "name": "Grammar",      "nameCn": "语法",       "color": "#8b5cf6"},
    {"id": "C", "code": "READ",  "name": "Reading",      "nameCn": "阅读",       "color": "#10b981"},
    {"id": "D", "code": "CLOZE", "name": "Cloze",        "nameCn": "完形填空",   "color": "#f59e0b"},
    {"id": "E", "code": "FILL",  "name": "Grammar Filling", "nameCn": "语法填空", "color": "#ec4899"},
    {"id": "F", "code": "WRIT",  "name": "Writing",      "nameCn": "写作",       "color": "#ef4444"},
    {"id": "G", "code": "LIST",  "name": "Listening",    "nameCn": "听力",       "color": "#06b6d4"},
    {"id": "H", "code": "STRAT", "name": "Test Strategy","nameCn": "考试策略",   "color": "#64748b"},
    {"id": "I", "code": "COMP",  "name": "Comprehensive Training", "nameCn": "综合训练", "color": "#0ea5e9"},
]

# Tree: category → topics → skills → subskills
KNOWLEDGE_MAP = {
    "A": {
        "nameCn": "词汇", "weight": 0.18,
        "categories": [
            {"id": "A1", "nameCn": "核心 3500 词", "topics": [
                {"id": "A1.1", "nameCn": "一词多义 / 熟词生义", "skills": [
                    {"id": "A1.1.1", "nameCn": "常见熟词生义 60 组", "subskills": ["book 预订", "bear 承受", "address 解决", "reserve 预订/保留", "last 持续"]},
                    {"id": "A1.1.2", "nameCn": "语境代入检验法", "subskills": ["第一词义代入不通则换义", "词性判断先行"]},
                ]},
                {"id": "A1.2", "nameCn": "词义辨析组（20 组）", "skills": [
                    {"id": "A1.2.1", "nameCn": "形近/义近动词辨析", "subskills": ["rise/raise/arouse", "adapt/adopt/adjust", "persuade/advise", "assure/ensure/insure"]},
                    {"id": "A1.2.2", "nameCn": "名词与形容词辨析", "subskills": ["journey/travel/trip/voyage", "lively/alive/living/live", "opportunity/chance"]},
                ]},
                {"id": "A1.3", "nameCn": "固定搭配与动词短语", "skills": [
                    {"id": "A1.3.1", "nameCn": "按动词归组记短语", "subskills": ["take 组", "come 组", "turn 组", "put 组", "go 组", "hold/bring 组"]},
                    {"id": "A1.3.2", "nameCn": "介词搭配", "subskills": ["on time / in addition / by accident / at the moment"]},
                ]},
                {"id": "A1.4", "nameCn": "派生与词性转换", "skills": [
                    {"id": "A1.4.1", "nameCn": "高频后缀", "subskills": ["-ment/-ness/-tion（名）", "-ful/-ous/-ive（形）", "-ly（副）"]},
                    {"id": "A1.4.2", "nameCn": "反义前缀", "subskills": ["dis- / un- / in- / im- / ir-"]},
                ]},
            ]},
            {"id": "A2", "nameCn": "阅读高频词", "topics": [
                {"id": "A2.1", "nameCn": "说明文/议论文主题词", "skills": [
                    {"id": "A2.1.1", "nameCn": "学术与科普高频词", "subskills": ["研究类", "环境类", "科技类"]},
                ]},
            ]},
            {"id": "A3", "nameCn": "写作升级词块", "topics": [
                {"id": "A3.1", "nameCn": "续写动作/情感词块", "skills": [
                    {"id": "A3.1.1", "nameCn": "身体反应与情感比喻词块", "subskills": ["hands trembled", "a chill ran down one's spine", "joy washed over sb."]},
                ]},
                {"id": "A3.2", "nameCn": "应用文功能词块", "skills": [
                    {"id": "A3.2.1", "nameCn": "书信功能句词块", "subskills": ["I'm writing to...", "It would be helpful if...", "Looking forward to..."]},
                ]},
            ]},
            {"id": "A4", "nameCn": "听力场景词", "topics": [
                {"id": "A4.1", "nameCn": "场景标志词", "skills": [
                    {"id": "A4.1.1", "nameCn": "六类高频场景词", "subskills": ["医院", "机场", "图书馆", "餐厅", "师生", "租房"]},
                ]},
            ]},
        ],
    },
    "B": {
        "nameCn": "语法", "weight": 0.13,
        "categories": [
            {"id": "B1", "nameCn": "句子结构基础", "topics": [
                {"id": "B1.1", "nameCn": "基本句型与成分", "skills": [
                    {"id": "B1.1.1", "nameCn": "五种基本句型", "subskills": ["主谓", "主谓宾", "主系表", "双宾", "复合宾语"]},
                    {"id": "B1.1.2", "nameCn": "句子成分划分", "subskills": ["找谓语定主干", "定语/状语识别"]},
                ]},
                {"id": "B1.2", "nameCn": "三大从句", "skills": [
                    {"id": "B1.2.1", "nameCn": "定语从句", "subskills": ["关系代词选择", "关系副词 where/when/why", "介词+which"]},
                    {"id": "B1.2.2", "nameCn": "名词性从句", "subskills": ["that vs what", "whether/if", "主语/宾语/表语/同位语从句"]},
                    {"id": "B1.2.3", "nameCn": "状语从句", "subskills": ["时间/条件/让步/原因/结果"]},
                ]},
                {"id": "B1.3", "nameCn": "并列与连接", "skills": [
                    {"id": "B1.3.1", "nameCn": "并列连词与逻辑词", "subskills": ["and/but/or/so", "both...and / either...or / not only...but also"]},
                ]},
            ]},
            {"id": "B2", "nameCn": "动词体系", "topics": [
                {"id": "B2.1", "nameCn": "时态", "skills": [
                    {"id": "B2.1.1", "nameCn": "时间轴与标志词", "subskills": ["过去锚点", "since / so far / by the time", "主将从现"]},
                    {"id": "B2.1.2", "nameCn": "十种时态用法", "subskills": ["一般现在/过去/将来", "现在/过去进行", "现在/过去完成", "现在完成进行"]},
                ]},
                {"id": "B2.2", "nameCn": "语态", "skills": [
                    {"id": "B2.2.1", "nameCn": "被动语态", "subskills": ["be done 构建", "完成时被动", "主动被动判断"]},
                ]},
                {"id": "B2.3", "nameCn": "主谓一致", "skills": [
                    {"id": "B2.3.1", "nameCn": "就近/就远与集合名词", "subskills": ["there be", "each/every", "the number of vs a number of"]},
                ]},
                {"id": "B2.4", "nameCn": "情态与虚拟", "skills": [
                    {"id": "B2.4.1", "nameCn": "情态动词推测与虚拟语气", "subskills": ["must have done", "if 虚拟三时态", "should have done"]},
                ]},
            ]},
            {"id": "B3", "nameCn": "非谓语动词（核心易错）", "topics": [
                {"id": "B3.1", "nameCn": "不定式", "skills": [
                    {"id": "B3.1.1", "nameCn": "不定式功能", "subskills": ["表目的", "作宾语", "作定语", "作结果状语"]},
                ]},
                {"id": "B3.2", "nameCn": "动名词", "skills": [
                    {"id": "B3.2.1", "nameCn": "动名词功能", "subskills": ["作主语/宾语", "固定搭配（enjoy/suggest/avoid）"]},
                ]},
                {"id": "B3.3", "nameCn": "分词", "skills": [
                    {"id": "B3.3.1", "nameCn": "现在分词 vs 过去分词", "subskills": ["主动进行用 doing", "被动完成用 done", "逻辑主语判定"]},
                ]},
                {"id": "B3.4", "nameCn": "用法比较与常见错误", "skills": [
                    {"id": "B3.4.1", "nameCn": "非谓语三选一判断流程", "subskills": ["句中是否已有谓语", "与逻辑主语关系", "时间先后"]},
                    {"id": "B3.4.2", "nameCn": "高频错误清单", "subskills": ["一句两谓语", "分词悬垂", "to do / doing 混用"]},
                ]},
            ]},
            {"id": "B4", "nameCn": "其他考点", "topics": [
                {"id": "B4.1", "nameCn": "冠词与介词", "skills": [
                    {"id": "B4.1.1", "nameCn": "冠词 a/an/the", "subskills": ["泛指/特指", "发音决定 an（an hour / a university）"]},
                ]},
                {"id": "B4.2", "nameCn": "代词与 it", "skills": [
                    {"id": "B4.2.1", "nameCn": "代词指代与形式主语", "subskills": ["it 形式主语/宾语", "those / one 指代", "反身代词"]},
                ]},
                {"id": "B4.3", "nameCn": "形容词副词与比较", "skills": [
                    {"id": "B4.3.1", "nameCn": "比较结构与倍数", "subskills": ["as...as", "the more...the more", "倍数表达"]},
                ]},
                {"id": "B4.4", "nameCn": "特殊句式", "skills": [
                    {"id": "B4.4.1", "nameCn": "倒装/强调/省略/独立主格", "subskills": ["only + 状语倒装", "It is...that 强调", "独立主格结构"]},
                ]},
            ]},
        ],
    },
    "C": {
        "nameCn": "阅读", "weight": 0.20,
        "categories": [
            {"id": "C1", "nameCn": "细节理解题", "topics": [
                {"id": "C1.1", "nameCn": "关键词定位法", "skills": [
                    {"id": "C1.1.1", "nameCn": "不可替换词定位", "subskills": ["人名/数字/专有名词", "回原文定位", "逐项比对"]},
                    {"id": "C1.1.2", "nameCn": "同义替换识别", "subskills": ["benefit ↔ do good to", "表同义改写"]},
                ]},
                {"id": "C1.2", "nameCn": "四大陷阱", "skills": [
                    {"id": "C1.2.1", "nameCn": "张冠李戴/程度扩大/无中生有/正反混淆", "subskills": ["换主语识别", "some→all 识别", "原词照搬反是陷阱"]},
                ]},
            ]},
            {"id": "C2", "nameCn": "推理判断题", "topics": [
                {"id": "C2.1", "nameCn": "证据链推理", "skills": [
                    {"id": "C2.1.1", "nameCn": "三类合法推理", "subskills": ["由数据推趋势", "由行为推态度", "由对比推差异"]},
                    {"id": "C2.1.2", "nameCn": "排除常识干扰项", "subskills": ["生活常识对但原文无关"]},
                ]},
            ]},
            {"id": "C3", "nameCn": "主旨与标题题", "topics": [
                {"id": "C3.1", "nameCn": "主旨句位置", "skills": [
                    {"id": "C3.1.1", "nameCn": "首段末句 > 末段 > 各段首句", "subskills": ["各段首句串读得结构"]},
                ]},
                {"id": "C3.2", "nameCn": "标题三标准", "skills": [
                    {"id": "C3.2.1", "nameCn": "覆盖全文/含主题词/精确不夸大", "subskills": ["排除过宽", "排除过窄"]},
                ]},
            ]},
            {"id": "C4", "nameCn": "词义猜测题", "topics": [
                {"id": "C4.1", "nameCn": "四线索排查", "skills": [
                    {"id": "C4.1.1", "nameCn": "定义/举例/对比/因果线索", "subskills": ["or / that is / 破折号", "such as / for instance", "but / unlike / while", "so / because"]},
                ]},
            ]},
            {"id": "C5", "nameCn": "作者态度题", "topics": [
                {"id": "C5.1", "nameCn": "态度词三档库", "skills": [
                    {"id": "C5.1.1", "nameCn": "积极/消极/中性词库", "subskills": ["objective 默认", "indifferent 几乎永远是干扰项", "转折让步后半句"]},
                ]},
            ]},
            {"id": "C6", "nameCn": "七选五", "topics": [
                {"id": "C6.1", "nameCn": "逻辑衔接定位", "skills": [
                    {"id": "C6.1.1", "nameCn": "三步判定", "subskills": ["逻辑一致", "词汇复现", "代词指代"]},
                    {"id": "C6.1.2", "nameCn": "段首空/段尾空", "subskills": ["段首空统领下文", "段尾空总结上文"]},
                ]},
            ]},
            {"id": "C7", "nameCn": "阅读速度与定位", "topics": [
                {"id": "C7.1", "nameCn": "限时与篇章结构", "skills": [
                    {"id": "C7.1.1", "nameCn": "7 分钟/篇限时", "subskills": ["先题后文", "略读定位"]},
                    {"id": "C7.1.2", "nameCn": "长难句拆解", "subskills": ["找主干", "剥离从句与插入语"]},
                ]},
            ]},
        ],
    },
    "D": {
        "nameCn": "完形填空", "weight": 0.10,
        "categories": [
            {"id": "D1", "nameCn": "线索体系", "topics": [
                {"id": "D1.1", "nameCn": "词汇复现线索", "skills": [
                    {"id": "D1.1.1", "nameCn": "同词/同义/上下义复现", "subskills": ["300 词后同词再现", "problem ↔ difficulty", "apple/banana → food"]},
                ]},
                {"id": "D1.2", "nameCn": "逻辑关系线索", "skills": [
                    {"id": "D1.2.1", "nameCn": "but/however 取反，so/therefore 取同", "subskills": ["instead", "while 对比", "动词服务于情节目标"]},
                ]},
                {"id": "D1.3", "nameCn": "情感线索", "skills": [
                    {"id": "D1.3.1", "nameCn": "情感地图（遇挫→转折→升华）", "subskills": ["积极/消极分派", "段落情感基调定夺"]},
                ]},
                {"id": "D1.4", "nameCn": "固定搭配与熟词生义", "skills": [
                    {"id": "D1.4.1", "nameCn": "动词短语与介词搭配", "subskills": ["face one's fear", "take in/up/over"]},
                ]},
            ]},
            {"id": "D2", "nameCn": "篇章与纪律", "topics": [
                {"id": "D2.1", "nameCn": "三步法纪律", "skills": [
                    {"id": "D2.1.1", "nameCn": "3 分钟通读抓主题 → 逐题选 → 带答案通读查逻辑", "subskills": ["人+事+情感基调"]},
                ]},
                {"id": "D2.2", "nameCn": "错题归因", "skills": [
                    {"id": "D2.2.1", "nameCn": "记录线索类型与呼应点行号", "subskills": ["10 篇后统计最弱线索"]},
                ]},
            ]},
        ],
    },
    "E": {
        "nameCn": "语法填空", "weight": 0.10,
        "categories": [
            {"id": "E1", "nameCn": "有提示词", "topics": [
                {"id": "E1.1", "nameCn": "时态语态（四步流程）", "skills": [
                    {"id": "E1.1.1", "nameCn": "找时间状语→主被动→时态→主将从现", "subskills": ["since/so far → 现在完成", "by + 过去 → 过去完成"]},
                ]},
                {"id": "E1.2", "nameCn": "非谓语（doing/done/to do）", "skills": [
                    {"id": "E1.2.1", "nameCn": "三选一流程", "subskills": ["目的/将来 to do", "主动/进行 doing", "被动/完成 done"]},
                ]},
                {"id": "E1.3", "nameCn": "词性转换", "skills": [
                    {"id": "E1.3.1", "nameCn": "按位置职能定词性", "subskills": ["冠词/形容词后 → 名词", "名词前/系动词后 → 形容词", "修饰动词/整句 → 副词"]},
                ]},
            ]},
            {"id": "E2", "nameCn": "无提示词", "topics": [
                {"id": "E2.1", "nameCn": "冠词与介词", "skills": [
                    {"id": "E2.1.1", "nameCn": "泛指/特指与固定搭配", "subskills": ["a/an/the", "介词短语表"]},
                ]},
                {"id": "E2.2", "nameCn": "代词与连接词", "skills": [
                    {"id": "E2.2.1", "nameCn": "两问定位", "subskills": ["it/they/those", "what vs that", "whatever/whoever"]},
                ]},
                {"id": "E2.3", "nameCn": "并列与逻辑词", "skills": [
                    {"id": "E2.3.1", "nameCn": "并列连词与句首逻辑词", "subskills": ["or 表否则", "递进/转折/因果"]},
                ]},
            ]},
        ],
    },
    "F": {
        "nameCn": "写作", "weight": 0.14,
        "categories": [
            {"id": "F1", "nameCn": "应用文（15 分）", "topics": [
                {"id": "F1.1", "nameCn": "三段式结构", "skills": [
                    {"id": "F1.1.1", "nameCn": "开头身份+目的 / 主体要点 / 结尾期待", "subskills": ["万能功能句", "要点不漏"]},
                ]},
                {"id": "F1.2", "nameCn": "格式与降档雷区", "skills": [
                    {"id": "F1.2.1", "nameCn": "称呼落款/字数/时态/中式直译", "subskills": ["Li Hua 不写真名", "80 词底线"]},
                ]},
                {"id": "F1.3", "nameCn": "句式升级", "skills": [
                    {"id": "F1.3.1", "nameCn": "一处非谓语 + 一处强调/倒装 + 一处高级衔接", "subskills": ["分词作状语", "Only then did I..."]},
                ]},
                {"id": "F1.4", "nameCn": "各类型信函", "skills": [
                    {"id": "F1.4.1", "nameCn": "建议/邀请/申请/感谢/通知", "subskills": ["变更类通知三步走"]},
                ]},
            ]},
            {"id": "F2", "nameCn": "读后续写（25 分）", "topics": [
                {"id": "F2.1", "nameCn": "读透原文", "skills": [
                    {"id": "F2.1.1", "nameCn": "情节六要素划线法", "subskills": ["人物/矛盾/情感线/时空/两段首句/未回收伏笔"]},
                ]},
                {"id": "F2.2", "nameCn": "情节设计", "skills": [
                    {"id": "F2.2.1", "nameCn": "两段五步走", "subskills": ["一段尝试与波折", "二段解决与升华", "不新增人物/不切场景/不空降巧合"]},
                ]},
                {"id": "F2.3", "nameCn": "动作描写", "skills": [
                    {"id": "F2.3.1", "nameCn": "五感 + 小动作链", "subskills": ["核心动作+身体部位/工具+环境反应"]},
                ]},
                {"id": "F2.4", "nameCn": "情感描写与升华", "skills": [
                    {"id": "F2.4.1", "nameCn": "三层递进与升华句", "subskills": ["身体信号→比喻→结尾升华", "升华必须由经历推出"]},
                ]},
                {"id": "F2.5", "nameCn": "语言硬伤自查", "skills": [
                    {"id": "F2.5.1", "nameCn": "交卷前 3 分钟清单", "subskills": ["时态/主谓一致/段首句/中式英语/拼写/代词统一"]},
                ]},
                {"id": "F2.6", "nameCn": "素材本与仿写", "skills": [
                    {"id": "F2.6.1", "nameCn": "四类归档与每周背诵", "subskills": ["动作/情感/环境/升华", "精读日摘 3 句"]},
                ]},
            ]},
        ],
    },
    "G": {
        "nameCn": "听力", "weight": 0.10,
        "categories": [
            {"id": "G1", "nameCn": "题型考点", "topics": [
                {"id": "G1.1", "nameCn": "数字与计算", "skills": [
                    {"id": "G1.1.1", "nameCn": "先记原值再等条件", "subskills": ["half/twice/30% off", "later/earlier", "干扰项常为原价"]},
                ]},
                {"id": "G1.2", "nameCn": "场景地点与职业", "skills": [
                    {"id": "G1.2.1", "nameCn": "场景标志词推断", "subskills": ["renew/overdue → 图书馆", "避免凭个别词过度推断"]},
                ]},
                {"id": "G1.3", "nameCn": "观点态度与建议", "skills": [
                    {"id": "G1.3.1", "nameCn": "转折后定位答案", "subskills": ["but/however/actually", "Why not / You'd better"]},
                ]},
                {"id": "G1.4", "nameCn": "主旨与话题", "skills": [
                    {"id": "G1.4.1", "nameCn": "双方反复呼应的核心名词", "subskills": ["排除只出现一次的细节"]},
                ]},
                {"id": "G1.5", "nameCn": "独白信息捕捉", "skills": [
                    {"id": "G1.5.1", "nameCn": "读题划关键词 + 听到即选", "subskills": ["结尾补充信息必设考点"]},
                ]},
            ]},
            {"id": "G2", "nameCn": "基本功", "topics": [
                {"id": "G2.1", "nameCn": "辨音与听写", "skills": [
                    {"id": "G2.1.1", "nameCn": "连读/弱读/同义替换", "subskills": ["错题句跟读 3 遍", "数字月份星期滚动听写"]},
                ]},
            ]},
        ],
    },
    "H": {
        "nameCn": "考试策略", "weight": 0.05,
        "categories": [
            {"id": "H1", "nameCn": "时间与顺序", "topics": [
                {"id": "H1.1", "nameCn": "120 分钟分配", "skills": [
                    {"id": "H1.1.1", "nameCn": "听力20 + 阅读35 + 七选五8 + 完形15 + 语法填空10 + 写作32", "subskills": ["涂卡与检查预留"]},
                ]},
                {"id": "H1.2", "nameCn": "答题顺序与取舍", "skills": [
                    {"id": "H1.2.1", "nameCn": "先易后难与止损线", "subskills": ["单题超时即跳"]},
                ]},
            ]},
            {"id": "H2", "nameCn": "状态管理", "topics": [
                {"id": "H2.1", "nameCn": "生物钟与心态", "skills": [
                    {"id": "H2.1.1", "nameCn": "15:00–17:00 时段同步", "subskills": ["考前两周主块调至该时段"]},
                ]},
            ]},
        ],
    },
    "I": {
        "nameCn": "综合训练", "weight": 0.10,
        "categories": [
            {"id": "I1", "nameCn": "限时训练", "topics": [
                {"id": "I1.1", "nameCn": "单题型限时", "skills": [
                    {"id": "I1.1.1", "nameCn": "完形 15 分钟 / 语法填空 10 分钟 / 阅读 7 分钟每篇", "subskills": ["达标线自测"]},
                ]},
                {"id": "I2.1", "nameCn": "整卷限时", "skills": [
                    {"id": "I2.1.1", "nameCn": "120 分钟全真", "subskills": ["客观题 + 写作分卷计分"]},
                ]},
            ]},
            {"id": "I3", "nameCn": "真题与模考", "topics": [
                {"id": "I3.1", "nameCn": "真题规律分析", "skills": [
                    {"id": "I3.1.1", "nameCn": "近 5 年新课标 I 卷逐套吃干", "subskills": ["错题归因清零"]},
                ]},
                {"id": "I3.2", "nameCn": "全真模考", "skills": [
                    {"id": "I3.2.1", "nameCn": "6 次全真模考", "subskills": ["对照里程碑 ±3 分"]},
                ]},
            ]},
        ],
    },
}

# ==========================================================================
# 2. Phases（STEP 4）
# ==========================================================================

PHASES = [
    {"id": 0, "nameCn": "基础诊断", "nameEn": "Diagnostic", "weeks": "W1", "days": "Day 001-007",
     "goal": "建立能力基线，跑通系统与学习纪律；不确定目标分数与弱项定位。",
     "assessment": "全卷限时诊断 + 逐题归因", "passing": "完成全部诊断项并生成能力基线（允许 Confidence=Low）",
     "remediation": "若诊断无法完成，顺延 1 天并降低诊断卷难度"},
    {"id": 1, "nameCn": "词汇筑基 + 语法填空规律", "nameEn": "Foundation", "weeks": "W2–W6", "days": "Day 008-042",
     "goal": "吃透语法填空 6 考点（性价比之王，目标 12+/15）；应用文模板成型（保 11+）；词汇一轮启动。",
     "assessment": "语法填空整篇限时 + 应用文成篇", "passing": "语法填空 ≥12/15；应用文 ≥11/15",
     "remediation": "未达标：对应考点单元重复 1 天 + 每日增加 15 分钟专项"},
    {"id": 2, "nameCn": "阅读方法全覆盖 + 完形线索体系", "nameEn": "Methods", "weeks": "W7–W12", "days": "Day 043-084",
     "goal": "六大阅读题型方法全覆盖，七选五成型；完形四类线索建立纪律（弱项第一批次）。",
     "assessment": "阅读限时综合 + 完形整篇", "passing": "阅读细节/推理正确率 ≥80%；完形 ≥12/15",
     "remediation": "按错误类别定向加练，不推翻计划"},
    {"id": 3, "nameCn": "完形强化 + 续写入门", "nameEn": "Cloze & Writing Intro", "weeks": "W13–W18", "days": "Day 085-126",
     "goal": "完形弱项定向突破（错题归因→最弱线索加练）；读后续写五步法入门，动作/情感描写成型。",
     "assessment": "完形 2 篇连做 + 续写仿写 1 篇", "passing": "完形 ≥12/15；续写（仿写）≥18/25",
     "remediation": "完形连续两篇 <10/15 → 进入 REINFORCEMENT 强化状态，每日加 20 分钟线索专练"},
    {"id": 4, "nameCn": "阅读提速 + 续写独立成文", "nameEn": "Speed & Independence", "weeks": "W19–W24", "days": "Day 127-168",
     "goal": "阅读限时提速到 7 分钟/篇；读后续写独立成文 8 篇（限时 30 分钟），素材本四类归档。",
     "assessment": "阅读整卷限时 + 续写独立成文", "passing": "阅读整卷客观题 ≥92/110；续写独立成文 ≥20/25",
     "remediation": "续写情节跑偏 → 回 7.2 铁律自查，每周增 1 篇仿写"},
    {"id": 5, "nameCn": "真题实战", "nameEn": "Real Papers", "weeks": "W25–W30", "days": "Day 169-210",
     "goal": "近 5 年新课标 I 卷逐套吃干（完形/阅读/语法填空/写作/听力分项精做），错题全部归因。",
     "assessment": "真题客观题部分", "passing": "真题客观题 ≥95/110，错题 100% 归因",
     "remediation": "按真题暴露的高频错点回炉对应 Unit"},
    {"id": 6, "nameCn": "综合强化 + 全真模考", "nameEn": "Mock Exams", "weeks": "W31–W36", "days": "Day 211-252",
     "goal": "6 次全真模考（120 分钟），弱项清零，高频错点回看，时间分配定型。",
     "assessment": "全真模考", "passing": "模考总分 ≥120，写作 ≥28",
     "remediation": "连续两个里程碑未达标 → 弱项模块每日加 30 分钟（从精读块调拨）"},
    {"id": 7, "nameCn": "考前调频", "nameEn": "Taper", "weeks": "W37–W38", "days": "Day 253-266",
     "goal": "保持手感（旧题、不刷新题），回背素材本与辨析组，错题红标清零，生物钟调至 15:00–17:00。",
     "assessment": "错题红标清零 + 素材本 30 句过关", "passing": "红标清零，素材本抽查 ≥90%",
     "remediation": "不做新难题，只做已错题与素材回背"},
]

# ==========================================================================
# 3. Units（STEP 5）—— 含依赖关系、目标、难度、预计时间、检测
#    plan = 该 Unit 占用的"专项主块(120min)"每日任务
#    每一项：(任务描述, 分钟)；同一 Unit 的 plan 长度 == days
# ==========================================================================

UNITS = [
    # ---------------- Phase 0 ----------------
    dict(id="P0-001", nameCn="全卷限时诊断", module="I", phase=0, days=2, difficulty="Basic",
         prereq=[], objective="在真实限时条件下取得客观题与写作的基线数据，作为能力评分与 Confidence 的唯一初始依据。",
         skills=["I2.1.1"], estMin=240,
         assessment=("诊断卷", "完整完成客观题 + 应用文 + 续写；记录各题型得分与耗时"),
         plan=[
             [("全卷 120 分钟限时诊断（客观题 110 分部分）", 90), ("应用文写作（限时 20 分钟）", 20), ("读后续写（限时 30 分钟）", 30)],
             [("逐题归因：错因标签 + 考点编号", 60), ("能力基线评分（0–100）与 Confidence 标注", 40), ("弱项排序与 Master Plan 校验", 20)],
         ]),
    dict(id="P0-002", nameCn="学习工具与纪律建立", module="H", phase=0, days=2, difficulty="Basic",
         prereq=["P0-001"], objective="建立错题本、素材本、辨析组本与三色标记法；跑通每日闭环流程。",
         skills=["I3.2.1"], estMin=240,
         assessment=("流程演练", "能独立完成一次「学习→练习→测试→错题→归因→复习」闭环"),
         plan=[
             [("错题本 / 素材本 / 辨析组本三本建立与分区", 50), ("三色标记法规则落地（红/黄/绿）", 40), ("三步法纪律演练（完形）", 30)],
             [("词汇打卡流程与记忆法（新词40 + 复习80）", 60), ("每日闭环流程走查与打卡跑通", 40), ("周回流夜流程演练", 20)],
         ]),
    dict(id="P0-003", nameCn="基础摸底专项", module="A", phase=0, days=2, difficulty="Basic",
         prereq=["P0-001"], objective="量化词汇量与语法/阅读/完形/续写分项基线，定位最薄弱模块。",
         skills=["A1.1.1", "B1.1.1", "C1.1.1", "D1.1.1"], estMin=240,
         assessment=("摸底卷", "词汇量估算 + 语法诊断 + 各模块正确率"),
         plan=[
             [("词汇量测评（700 基础词 + 3500 核心词抽样）", 60), ("语法诊断卷（覆盖 A–D 类考点）", 60)],
             [("阅读 2 篇 + 完形 1 篇摸底计时", 60), ("续写试写 1 篇（限时 30 分钟）", 60)],
         ]),

    # ---------------- Phase 1：词汇筑基 + 语法填空规律（30 天） ----------------
    dict(id="B-001", nameCn="句子结构基础与三大从句", module="B", phase=1, days=2, difficulty="Basic",
         prereq=["P0-003"], objective="能划分句子成分、识别主谓宾，正确选择定语/名词性/状语从句关系词，为语法填空与长难句打地基。",
         skills=["B1.1.1", "B1.1.2", "B1.2.1", "B1.2.2", "B1.2.3"], estMin=240,
         assessment=("从句专项 20 题", "≥80%"),
         plan=[
             [("五种基本句型与句子成分划分", 30), ("找谓语定主干：长句拆分演练", 30), ("定语从句关系词选择流程", 35), ("真题句例对照分析", 25)],
             [("名词性从句：that vs what 辨析", 35), ("状语从句与并列句辨析", 30), ("从句专项练习 20 题", 35), ("错题归因 + 从句判断流程默写", 20)],
         ]),
    dict(id="B-002", nameCn="时态与语态系统", module="B", phase=1, days=3, difficulty="Intermediate",
         prereq=["B-001"], objective="建立时间轴思维，能在语篇中判定时态与主被动，掌握完成时与主谓一致。",
         skills=["B2.1.1", "B2.1.2", "B2.2.1", "B2.3.1"], estMin=360,
         assessment=("时态语态混合 20 题", "≥80%"),
         plan=[
             [("时间轴与十种时态标志词", 30), ("一般/进行/完成三组对比", 35), ("练习 20 题", 30), ("真题句时态标注", 25)],
             [("被动语态构建：be done 与主被动判断", 30), ("完成时被动与情态被动", 30), ("练习 20 题", 35), ("错题归因", 25)],
             [("主谓一致（就近/就远/集合名词）", 30), ("时态混合判断流程", 30), ("综合练习 25 题", 35), ("错题归因 + 流程默写", 25)],
         ]),
    dict(id="B-003", nameCn="非谓语动词系统", module="B", phase=1, days=4, difficulty="Intermediate",
         prereq=["B-002"], objective="掌握不定式/动名词/分词的用法与三选一判断流程，能识别「一句两谓语」等高频错误。",
         skills=["B3.1.1", "B3.2.1", "B3.3.1", "B3.4.1", "B3.4.2"], estMin=480,
         assessment=("非谓语专项 25 题", "≥80%；三选一流程能口述"),
         plan=[
             [("不定式功能：表目的/作宾语/作定语/结果状语", 30), ("不定式 vs 动名词意义差异（remember/forget/stop）", 35), ("练习 20 题", 30), ("真题句例分析", 25)],
             [("动名词功能与固定搭配（enjoy/suggest/avoid/mind）", 30), ("动名词复合结构与完成式", 30), ("练习 20 题", 35), ("错题归因", 25)],
             [("现在分词 vs 过去分词：主动进行 / 被动完成", 35), ("逻辑主语判定方法", 30), ("练习 20 题", 30), ("真题句例分析", 25)],
             [("非谓语三选一判断流程固化", 30), ("非谓语综合练习 25 题", 45), ("高频错误清单自查（两句一谓语/悬垂）", 25), ("流程默写 + 错题归因", 20)],
         ]),
    dict(id="E-001", nameCn="语法填空·有提示词·时态语态", module="E", phase=1, days=2, difficulty="Intermediate",
         prereq=["B-002"], objective="用四步判断流程（时间状语→主被动→时态→主将从现）稳定拿分。",
         skills=["E1.1.1"], estMin=240,
         assessment=("语法填空整篇（真题风格）", "该考点空全对"),
         plan=[
             [("四步判断流程拆解与示范", 30), ("真题拆解 3 篇（该考点空逐空讲）", 50), ("限时 1 篇实训", 40)],
             [("限时 2 篇实训", 60), ("错题归因到考点编号（E1.1）", 40), ("判断流程复述默写", 20)],
         ]),
    dict(id="E-002", nameCn="语法填空·有提示词·非谓语", module="E", phase=1, days=2, difficulty="Intermediate",
         prereq=["B-003"], objective="在语篇中稳定判定 doing / done / to do，避免写出第二个谓语。",
         skills=["E1.2.1"], estMin=240,
         assessment=("语法填空整篇", "非谓语空 ≥90% 正确"),
         plan=[
             [("三选一流程与逻辑主语判定复习", 30), ("真题拆解 3 篇（非谓语空逐空讲）", 50), ("限时 1 篇实训", 40)],
             [("限时 2 篇实训", 60), ("错题归因（区分「不会」与「粗心」）", 40), ("流程默写", 20)],
         ]),
    dict(id="E-003", nameCn="语法填空·有提示词·词性转换", module="E", phase=1, days=2, difficulty="Basic",
         prereq=["B-001"], objective="按空格在句中的位置职能判断词性，熟记高频后缀与反义前缀。",
         skills=["E1.3.1", "A1.4.1", "A1.4.2"], estMin=240,
         assessment=("语法填空整篇", "词性转换空 ≥90% 正确"),
         plan=[
             [("位置职能定词性（名词/形容词/副词）", 35), ("高频后缀 -ment/-ness/-tion/-ful/-ous/-ive/-ly", 40), ("真题拆解 2 篇", 45)],
             [("反义前缀 dis-/un-/in-/im- 与拼写易错词", 30), ("限时 2 篇实训", 60), ("错题归因 + 后缀默写", 30)],
         ]),
    dict(id="E-004", nameCn="语法填空·无提示词·冠词与介词", module="E", phase=1, days=2, difficulty="Basic",
         prereq=["B-001"], objective="无提示词空先问「缺什么职能词」，掌握泛指/特指与高频介词搭配。",
         skills=["E2.1.1", "B4.1.1"], estMin=240,
         assessment=("语法填空整篇", "冠词/介词空 ≥85% 正确"),
         plan=[
             [("冠词 a/an/the：泛指首次 vs 特指再次", 35), ("发音决定 an（an hour / a university）", 25), ("介词固定搭配表（on time/in addition/by accident）", 40), ("真题拆解 2 篇", 20)],
             [("限时 2 篇实训", 60), ("错题归因归纳「空的位置 → 职能词」决策表", 40), ("决策表默写", 20)],
         ]),
    dict(id="E-005", nameCn="语法填空·无提示词·代词与连接词", module="E", phase=1, days=2, difficulty="Intermediate",
         prereq=["B-001"], objective="用「两问定位」区分代词指代与从句连接词，攻克 that/what 混用。",
         skills=["E2.2.1", "B4.2.1"], estMin=240,
         assessment=("语法填空整篇", "代词/连接词空 ≥85% 正确"),
         plan=[
             [("代词 it/they/them/those/one 指代判定", 35), ("从句缺成分 → what/who/which；不缺 → that/which", 40), ("真题拆解 2 篇", 45)],
             [("关系副词 where/when/why 与 whatever/whoever", 30), ("限时 2 篇实训", 60), ("错题归因 + 判断流程默写", 30)],
         ]),
    dict(id="E-006", nameCn="语法填空·无提示词·并列与逻辑词", module="E", phase=1, days=1, difficulty="Basic",
         prereq=["E-005"], objective="识别并列连词与句首逻辑词，掌握 or 表「否则」等近年常考用法。",
         skills=["E2.3.1", "B1.3.1"], estMin=120,
         assessment=("语法填空整篇", "逻辑词空 ≥85% 正确"),
         plan=[
             [("并列连词 both...and / either...or / not only...but also", 30), ("句首逻辑词：因果/转折/递进/让步", 30), ("or 表否则与祈使句搭配", 20), ("限时 1 篇实训 + 归因", 40)],
         ]),
    dict(id="W-001", nameCn="应用文·三段式结构与功能句", module="F", phase=1, days=2, difficulty="Basic",
         prereq=["P0-003"], objective="掌握约 80 词应用文的三段式骨架与万能功能句，做到「要点不漏、结构清晰」。",
         skills=["F1.1.1", "A3.2.1"], estMin=240,
         assessment=("应用文 1 篇", "四要素齐全，≥11/15"),
         plan=[
             [("三段式结构：身份+目的 / 2–3 要点 / 期待回复", 40), ("万能功能句背诵（目的/建议/结尾）", 40), ("范文骨架拆解 3 篇", 40)],
             [("按骨架写 1 篇（限时 20 分钟）", 50), ("对照要点清单自评与逐句修改", 45), ("功能句默写", 25)],
         ]),
    dict(id="W-002", nameCn="应用文·格式规范与降档雷区", module="F", phase=1, days=1, difficulty="Basic",
         prereq=["W-001"], objective="杜绝漏称呼/落款、字数不足、时态混乱、中式直译四类降档失分。",
         skills=["F1.2.1"], estMin=120,
         assessment=("应用文 1 篇", "无格式失分项"),
         plan=[
             [("称呼/正文/落款格式规范", 25), ("四类雷区案例对照", 35), ("中式直译改写练习（10 句）", 40), ("限时 1 篇 + 自查清单过一遍", 20)],
         ]),
    dict(id="W-003", nameCn="应用文·各类型信函", module="F", phase=1, days=3, difficulty="Intermediate",
         prereq=["W-002"], objective="覆盖建议信/邀请信/申请信/感谢信/通知五类，形成可迁移的写作流程。",
         skills=["F1.4.1"], estMin=360,
         assessment=("应用文 3 篇", "每篇 ≥11/15"),
         plan=[
             [("建议信 + 邀请信：要点展开与语气", 40), ("各写 1 篇骨架（限时 15 分钟/篇）", 50), ("对照范文修改", 30)],
             [("申请信 + 感谢信：个人信息与情感表达", 40), ("各写 1 篇（限时 20 分钟/篇）", 50), ("对照范文修改", 30)],
             [("通知类（含变更类三步走：原计划被动 + 新安排 + 歉意）", 40), ("写 1 篇变更通知（限时 20 分钟）", 40), ("五类信函功能句总默写", 40)],
         ]),
    dict(id="W-004", nameCn="应用文·句式升级", module="F", phase=1, days=1, difficulty="Intermediate",
         prereq=["W-003"], objective="在模板正确的基础上用「一处非谓语 + 一处强调/倒装 + 一处高级衔接」再提 2 分。",
         skills=["F1.3.1"], estMin=120,
         assessment=("升级对比练习", "10 组原句 → 升级句，句句无语法错"),
         plan=[
             [("升级三处法讲解与示例", 30), ("10 组原句升级改写", 50), ("升级后自查语法硬伤", 20), ("整合进 1 篇成文", 20)],
         ]),
    dict(id="T-001", nameCn="语法填空整篇限时实训", module="E", phase=1, days=3, difficulty="Intermediate",
         prereq=["E-001", "E-002", "E-003", "E-004", "E-005", "E-006"], objective="把 6 个考点整合为稳定得分能力，达成 ≥12/15。",
         skills=["E1.1.1", "E1.2.1", "E1.3.1", "E2.1.1", "E2.2.1", "E2.3.1"], estMin=360,
         assessment=("语法填空 6 篇限时", "平均 ≥12/15，考点错误率 <15%"),
         plan=[
             [("限时 2 篇（10 分钟/篇）+ 逐空归因", 120)],
             [("限时 2 篇 + 按考点统计错误分布", 120)],
             [("限时 2 篇 + 最弱考点回炉 + 阶段自评", 120)],
         ]),

    # ---------------- Phase 2：阅读方法 + 完形线索（36 天） ----------------
    dict(id="R-001", nameCn="阅读·细节理解·关键词定位", module="C", phase=2, days=3, difficulty="Basic",
         prereq=["P0-003"], objective="用「不可替换词」定位 + 同义替换比对稳定拿下细节题。",
         skills=["C1.1.1", "C1.1.2"], estMin=360,
         assessment=("细节题 12 题", "≥80%"),
         plan=[
             [("关键词定位法：人名/数字/专有名词", 40), ("回原文定位与逐项比对示范", 40), ("真题 4 题精做", 40)],
             [("同义替换识别（benefit ↔ do good to）", 40), ("真题 6 题精做", 50), ("错题标注定位失误 vs 理解失误", 30)],
             [("限时 8 题（7 分钟/篇）", 60), ("错题归因 + 定位流程默写", 60)],
         ]),
    dict(id="R-002", nameCn="阅读·细节理解·四大陷阱", module="C", phase=2, days=2, difficulty="Intermediate",
         prereq=["R-001"], objective="识别张冠李戴/程度扩大/无中生有/正反混淆，不再被「眼熟选项」骗。",
         skills=["C1.2.1"], estMin=240,
         assessment=("陷阱识别 10 题", "≥80%"),
         plan=[
             [("四大陷阱逐类讲解与例证", 50), ("真题 6 题：给每个错项贴陷阱标签", 50), ("总结「原词照搬常是陷阱」", 20)],
             [("限时 8 题 + 逐项标注陷阱类型", 70), ("错题归因统计", 50)],
         ]),
    dict(id="R-003", nameCn="阅读·推理判断·证据链", module="C", phase=2, days=3, difficulty="Intermediate",
         prereq=["R-001"], objective="所有推断都能指出原文证据，排除「常识对但原文无关」的选项。",
         skills=["C2.1.1", "C2.1.2"], estMin=360,
         assessment=("推理题 10 题", "≥75%，每题能写出证据句"),
         plan=[
             [("三类合法推理：数据→趋势 / 行为→态度 / 对比→差异", 45), ("真题 4 题：写出证据链", 45), ("排除常识干扰项", 30)],
             [("真题 6 题：逐题写证据句", 60), ("错题归因（过度推断 vs 证据不足）", 60)],
             [("限时 8 题 + 证据句抽查", 70), ("推理题判断流程默写", 50)],
         ]),
    dict(id="R-004", nameCn="阅读·主旨大意与标题", module="C", phase=2, days=3, difficulty="Intermediate",
         prereq=["R-003"], objective="用「各段首句串读」快速定主旨，用三标准排除过宽/过窄标题。",
         skills=["C3.1.1", "C3.2.1"], estMin=360,
         assessment=("主旨/标题题 8 题", "≥80%"),
         plan=[
             [("主旨句位置：首段末句 > 末段 > 各段首句", 40), ("标题三标准与过宽/过窄案例", 40), ("真题 3 题精做", 40)],
             [("各段首句串读法演练（说明文/议论文各 1 篇）", 50), ("真题 5 题精做", 50), ("错题归因", 20)],
             [("限时 8 题 + 结构图默写", 70), ("主旨题流程默写", 50)],
         ]),
    dict(id="R-005", nameCn="阅读·词义猜测·四线索", module="C", phase=2, days=2, difficulty="Intermediate",
         prereq=["R-002"], objective="按定义/举例/对比/因果四线索猜词，并代入原句检验。",
         skills=["C4.1.1", "A1.1.2"], estMin=240,
         assessment=("猜词题 10 题", "≥80%"),
         plan=[
             [("四线索按序排查 + 破折号/or/that is", 45), ("真题 5 题精做（区分熟词生义）", 45), ("总结「背过的第一词义常是陷阱」", 30)],
             [("限时 8 题 + 逐题标注所用线索", 70), ("错题归因", 50)],
         ]),
    dict(id="R-006", nameCn="阅读·作者观点态度", module="C", phase=2, days=2, difficulty="Intermediate",
         prereq=["R-004"], objective="用态度词三档库判定作者态度，抓住转折/让步句后半句。",
         skills=["C5.1.1"], estMin=240,
         assessment=("态度题 8 题", "≥80%"),
         plan=[
             [("积极/消极/中性态度词三档库", 40), ("转折让步句后半句定真态度", 40), ("indifferent 为何几乎永远是干扰项", 20), ("真题 4 题", 20)],
             [("限时 8 题 + 归因", 70), ("态度词库默写", 50)],
         ]),
    dict(id="R-007", nameCn="七选五·逻辑衔接定位", module="C", phase=2, days=3, difficulty="Intermediate",
         prereq=["R-003", "B-001"], objective="用「逻辑一致 + 词汇复现 + 代词指代」三步判定七选五，段首空统领下文、段尾空总结上文。",
         skills=["C6.1.1", "C6.1.2"], estMin=360,
         assessment=("七选五 3 篇", "每篇 ≥4/5"),
         plan=[
             [("做题顺序：先看空前空后，再看选项", 35), ("逻辑一致：因果/转折同向延续", 40), ("真题 1 篇精做", 45)],
             [("词汇复现（原词/同义/上义词）", 40), ("代词指代锁定与就近原则", 40), ("真题 2 篇精做", 40)],
             [("限时 2 篇（8 分钟/篇）+ 归因", 70), ("段首空/段尾空判定口诀默写", 50)],
         ]),
    dict(id="R-008", nameCn="七选五·代词指代强化", module="C", phase=2, days=2, difficulty="Intermediate",
         prereq=["R-007"], objective="凡出现 they/it/this method 必能找到先行词，找不到即排除。",
         skills=["C6.1.1"], estMin=240,
         assessment=("七选五 2 篇", "每篇 ≥4/5"),
         plan=[
             [("指代词先行词匹配单复数训练", 45), ("两个空疑似同选项时的就近原则", 35), ("真题 1 篇", 40)],
             [("限时 2 篇 + 归因", 70), ("易错类型统计", 50)],
         ]),
    dict(id="D-001", nameCn="完形·词汇复现线索", module="D", phase=2, days=3, difficulty="Intermediate",
         prereq=["P0-003"], objective="建立「先通读抓主题，再找原文线索」的纪律，识别同词/同义/上下义复现。",
         skills=["D1.1.1", "D2.1.1"], estMin=360,
         assessment=("完形 3 篇", "每篇 ≥11/15"),
         plan=[
             [("三步法纪律：3 分钟通读抓主题（人+事+情感基调）", 40), ("同词复现（300 词后再现）", 40), ("真题 1 篇精做（标出每空呼应点）", 40)],
             [("同义复现（problem ↔ difficulty）", 40), ("上下义复现（apple/banana → food）", 35), ("真题 1 篇精做", 45)],
             [("真题 2 篇限时（15 分钟/篇）+ 呼应点行号标注", 80), ("错题归因（是否找到线索）", 40)],
         ]),
    dict(id="D-002", nameCn="完形·逻辑关系线索", module="D", phase=2, days=3, difficulty="Intermediate",
         prereq=["D-001"], objective="but/however/instead 取反，so/therefore 取同，while 对比；动词服务于情节目标。",
         skills=["D1.2.1"], estMin=360,
         assessment=("完形 3 篇", "每篇 ≥11/15"),
         plan=[
             [("转折取反：but/however/instead 识别", 40), ("因果取同：so/therefore 识别", 35), ("真题 1 篇精做", 45)],
             [("while 对比与并列逻辑", 35), ("动词选择题：主人公此刻的目标决定答案", 40), ("真题 1 篇精做", 45)],
             [("真题 2 篇限时 + 归因（逻辑方向是否判反）", 80), ("逻辑词清单默写", 40)],
         ]),
    dict(id="D-003", nameCn="完形·情感线索", module="D", phase=2, days=3, difficulty="Intermediate",
         prereq=["D-002"], objective="画情感地图（遇挫→转折→升华），先分积极/消极再定夺。",
         skills=["D1.3.1"], estMin=360,
         assessment=("完形 3 篇", "每篇 ≥12/15"),
         plan=[
             [("情感地图：worried/nervous → encouraged/determined → proud/grateful", 40), ("选项先分积极/消极两派", 40), ("真题 1 篇精做（画情感线）", 40)],
             [("段落情感基调定夺法", 35), ("真题 1 篇精做", 45), ("易错：四词都认识但方向判错", 40)],
             [("真题 2 篇限时 + 归因", 80), ("情感词汇分派默写", 40)],
         ]),
    dict(id="D-004", nameCn="完形·固定搭配与熟词生义", module="D", phase=2, days=2, difficulty="Intermediate",
         prereq=["D-003"], objective="按动词归组记短语，用「代入语境通不通」检验熟词生义。",
         skills=["D1.4.1", "A1.3.1"], estMin=240,
         assessment=("搭配题 20 题", "≥80%"),
         plan=[
             [("动词短语按 take/come/turn/put/go 归组", 45), ("face one's fear 类搭配 20 组", 35), ("真题 1 篇", 40)],
             [("熟词生义代入检验法 + 真题 2 篇限时", 80), ("搭配清单默写与错题归因", 40)],
         ]),
    dict(id="D-005", nameCn="完形·主题把握与整篇纪律", module="D", phase=2, days=2, difficulty="Intermediate",
         prereq=["D-004"], objective="固化「通读→逐题→带答案通读查逻辑」三步，杜绝从第 1 题逐空硬选。",
         skills=["D2.1.1", "D2.2.1"], estMin=240,
         assessment=("完形 2 篇", "每篇 ≥12/15"),
         plan=[
             [("三步法全流程演练 1 篇", 50), ("首句定主题（人+事+基调）专项", 30), ("真题 1 篇", 40)],
             [("真题 2 篇限时（15 分钟/篇）", 80), ("错题写「线索类型 + 呼应点行号」", 40)],
         ]),
    dict(id="T-002", nameCn="阅读限时综合（P2）", module="C", phase=2, days=3, difficulty="Intermediate",
         prereq=["R-001", "R-002", "R-003", "R-004", "R-005", "R-006", "R-007", "R-008"], objective="整合六大阅读题型，达成限时条件下稳定正确率。",
         skills=["C1.1.1", "C2.1.1", "C3.1.1", "C4.1.1", "C5.1.1", "C6.1.1"], estMin=360,
         assessment=("阅读 4 篇 + 七选五 1 篇", "细节/推理 ≥80%，七选五 ≥4/5"),
         plan=[
             [("限时 4 篇（7 分钟/篇）+ 逐题归因", 120)],
             [("七选五 2 篇 + 阅读 2 篇", 120)],
             [("整组限时 + 错误类型统计（定位/推理/主旨/猜词/态度）", 120)],
         ]),

    # ---------------- Phase 3：完形强化 + 续写入门（36 天） ----------------
    dict(id="D-006", nameCn="完形·线索混合与整篇实训", module="D", phase=3, days=4, difficulty="Advanced",
         prereq=["D-005", "T-002"], objective="四类线索混合应用，弱项定向突破到稳定 ≥12/15。",
         skills=["D1.1.1", "D1.2.1", "D1.3.1", "D1.4.1"], estMin=480,
         assessment=("完形 4 篇", "平均 ≥12/15"),
         plan=[
             [("混合线索 2 篇：每空标注线索类型", 100), ("错题归因与最弱线索定位", 20)],
             [("限时 2 篇（15 分钟/篇）", 80), ("错题重做原题", 40)],
             [("最弱线索定向加练 10 题", 60), ("真题 1 篇 + 归因", 60)],
             [("限时 2 篇 + 与阶段初对比", 80), ("弱项是否改善的结论与调整建议", 40)],
         ]),
    dict(id="D-007", nameCn="完形·错误模式识别与清零", module="D", phase=3, days=4, difficulty="Advanced",
         prereq=["D-006"], objective="从最近 30 道完形错题中寻找稳定薄弱点，提高权重并缩短复习周期。",
         skills=["D2.2.1"], estMin=480,
         assessment=("错题模式报告", "能指出「为什么总是错」并给出 3 条对策"),
         plan=[
             [("近 30 道完形错题分类统计（复现/逻辑/情感/搭配）", 70), ("定位最集中的 1–2 类错误", 30)],
             [("错误模式结论撰写", 40), ("针对最弱模式加练 10 题", 60)],
             [("针对性 1 篇 + 原错题重做", 80), ("确认是否真正掌握（连续两轮做对）", 40)],
             [("限时 2 篇验证 + 复习周期调整", 80), ("写入 Review Queue 与 Change Log 建议", 40)],
         ]),
    dict(id="R-009", nameCn="阅读·速度与长难句", module="C", phase=3, days=3, difficulty="Advanced",
         prereq=["T-002"], objective="提速到 7 分钟/篇，能拆解长难句主干。",
         skills=["C7.1.1", "C7.1.2"], estMin=360,
         assessment=("阅读 4 篇限时", "7 分钟/篇且正确率 ≥80%"),
         plan=[
             [("长难句拆解：找主干、剥离从句与插入语", 50), ("10 个长难句拆解练习", 70)],
             [("限时 4 篇（7 分钟/篇）", 90), ("错题归因（时间不够 vs 理解错误）", 30)],
             [("限时 4 篇 + 速度与正确率曲线记录", 90), ("提速策略结论", 30)],
         ]),
    dict(id="W-005", nameCn="续写·读透原文六要素", module="F", phase=3, days=3, difficulty="Intermediate",
         prereq=["P0-003"], objective="3 分钟划出人物/矛盾/情感线/时空/两个段首句/未回收伏笔。",
         skills=["F2.1.1"], estMin=360,
         assessment=("划线演练 3 篇", "六要素标注齐全，伏笔全部找出"),
         plan=[
             [("六要素划线法与示范 1 篇", 45), ("独立划线 2 篇 + 对比检查", 75)],
             [("伏笔回收专项：出现过的物品/承诺/人物", 45), ("划线 2 篇 + 列出必须回收的伏笔", 75)],
             [("限时 3 分钟划线 3 篇 + 自评", 70), ("误判案例复盘（伏笔失踪/情节跑偏）", 50)],
         ]),
    dict(id="W-006", nameCn="续写·两段五步情节设计", module="F", phase=3, days=4, difficulty="Advanced",
         prereq=["W-005"], objective="锁死情节链：一段尝试与波折、二段解决与升华；不新增人物、不切场景、不空降巧合。",
         skills=["F2.2.1"], estMin=480,
         assessment=("情节框架 4 篇", "每篇两段各司其职，伏笔回收"),
         plan=[
             [("两段五步标准情节链讲解", 45), ("真题 1 篇：写情节框架（不写全文）", 45), ("框架互评要点", 30)],
             [("第 1 段「尝试与波折」设计专项", 45), ("2 篇写第 1 段（限时 12 分钟）", 75)],
             [("第 2 段「解决与升华」设计专项", 45), ("2 篇写第 2 段（限时 12 分钟）", 75)],
             [("完整成文 1 篇（限时 30 分钟）", 60), ("按铁律自查（新增人物/切场景/空降巧合）", 60)],
         ]),
    dict(id="W-007", nameCn="续写·动作描写（五感+小动作链）", module="F", phase=3, days=4, difficulty="Intermediate",
         prereq=["W-006"], objective="把「干瘪句」升级为「做 + 小动作 + 五感」，摆脱堆形容词。",
         skills=["F2.3.1", "A3.1.1"], estMin=480,
         assessment=("升级练习 15 句", "每句含动作链或五感，无语法错"),
         plan=[
             [("扩写公式：核心动作 + 身体部位/工具 + 环境反应", 45), ("升级 8 句练习", 75)],
             [("紧张/恐惧/希望三类场景词块背诵", 50), ("升级 8 句练习", 70)],
             [("动作链仿写 1 篇（用满 6 处动作描写）", 80), ("对照范文修改", 40)],
             [("素材本动作类归档 15 句 + 背诵抽查", 80), ("限时 1 段动作描写", 40)],
         ]),
    dict(id="W-008", nameCn="续写·情感描写与升华句", module="F", phase=3, days=3, difficulty="Intermediate",
         prereq=["W-007"], objective="三层递进（身体信号→比喻→升华），升华句由本次经历自然推出。",
         skills=["F2.4.1"], estMin=360,
         assessment=("情感段落 3 段 + 升华句 5 句", "贴合情节，不超 2 句"),
         plan=[
             [("三层递进讲解与范文对照", 45), ("写情感段落 2 段", 75)],
             [("升华句型库（It was then that... / Never had she...）", 40), ("为 5 个情节写升华句", 80)],
             [("整合成 1 篇完整续写", 80), ("升华与伏笔呼应自查", 40)],
         ]),
    dict(id="W-009", nameCn="续写·语言硬伤自查清单", module="F", phase=3, days=2, difficulty="Basic",
         prereq=["W-008"], objective="交卷前 3 分钟按清单清零时态/主谓/段首句/中式英语/拼写/代词失分。",
         skills=["F2.5.1"], estMin=240,
         assessment=("自查演练 3 篇", "硬伤数从基线下降 ≥50%"),
         plan=[
             [("六项自查清单讲解 + 标出旧文中所有硬伤", 60), ("中式英语改写 15 句", 60)],
             [("限时 1 篇 + 3 分钟自查演练", 60), ("硬伤统计与个人高频错误清单定稿", 60)],
         ]),
    dict(id="W-010", nameCn="续写·素材本与仿写", module="F", phase=3, days=4, difficulty="Intermediate",
         prereq=["W-005"], objective="建立四类归档（动作/情感/环境/升华）的素材本并形成每周背诵节奏。",
         skills=["F2.6.1"], estMin=480,
         assessment=("素材本 60 句 + 抽查背诵", "抽查 ≥90% 正确"),
         plan=[
             [("四类归档体系建立 + 从精读摘 12 句", 70), ("背诵 12 句", 50)],
             [("仿写 1 篇（给范文照写）", 80), ("对照范文逐句改", 40)],
             [("再摘 12 句 + 背诵", 70), ("环境/升华类专项仿写 1 段", 50)],
             [("仿写 1 篇 + 素材本第一轮抽查", 80), ("归档整理与缺口补充", 40)],
         ]),
    dict(id="F-005", nameCn="应用文·实战与批改", module="F", phase=3, days=3, difficulty="Intermediate",
         prereq=["W-004"], objective="五类信函在限时条件下稳定 ≥11/15。",
         skills=["F1.4.1", "F1.3.1"], estMin=360,
         assessment=("应用文 3 篇", "平均 ≥11/15"),
         plan=[
             [("限时 1 篇（20 分钟）+ 对照要点清单批改", 80), ("失分点归类", 40)],
             [("限时 1 篇 + 句式升级", 80), ("与上篇对比进步点", 40)],
             [("限时 1 篇（陌生题型）+ 全流程自查", 80), ("三篇横向对比与个人模板定稿", 40)],
         ]),
    dict(id="T-003", nameCn="完形+续写联合训练（P3）", module="I", phase=3, days=2, difficulty="Advanced",
         prereq=["D-006", "D-007", "W-006"], objective="在 45 分钟内完成 1 篇完形 + 1 篇续写框架，模拟真实写作压力。",
         skills=["D1.1.1", "F2.2.1"], estMin=240,
         assessment=("联合训练 2 组", "完形 ≥12/15 且续写框架合格"),
         plan=[
             [("完形 1 篇（15 分钟）+ 续写框架（15 分钟）", 60), ("复盘时间分配与失误", 60)],
             [("同型训练 1 组 + 与上组对比", 60), ("结论写入 Change Log 建议", 60)],
         ]),

    # ---------------- Phase 4：阅读提速 + 续写独立成文（36 天） ----------------
    dict(id="W-011", nameCn="续写·独立成文实训（8 篇）", module="F", phase=4, days=8, difficulty="Advanced",
         prereq=["W-009", "W-010"], objective="在 30 分钟限时内独立完成 8 篇续写，稳定 ≥20/25。",
         skills=["F2.2.1", "F2.3.1", "F2.4.1", "F2.5.1"], estMin=960,
         assessment=("续写独立成文 8 篇", "平均 ≥20/25"),
         plan=[
             [("独立成文第 1 篇（限时 30 分钟）+ 对照范文逐句改", 120)],
             [("独立成文第 2 篇 + 逐句改 + 硬伤统计", 120)],
             [("独立成文第 3 篇 + 逐句改", 120)],
             [("独立成文第 4 篇 + 逐句改 + 与前 3 篇对比", 120)],
             [("独立成文第 5 篇（换题材）+ 逐句改", 120)],
             [("独立成文第 6 篇 + 逐句改", 120)],
             [("独立成文第 7 篇 + 逐句改", 120)],
             [("独立成文第 8 篇 + 8 篇横向复盘与个人高分模板定稿", 120)],
         ]),
    dict(id="W-012", nameCn="续写·对照范文精改", module="F", phase=4, days=3, difficulty="Advanced",
         prereq=["W-011"], objective="把「写完」升级为「改到位」，聚焦情节方向与语言两处失分。",
         skills=["F2.5.1", "F2.2.1"], estMin=360,
         assessment=("精改 3 篇", "每篇列出 ≥5 处具体改进"),
         plan=[
             [("情节方向对标：与范文差在哪", 60), ("改写 1 篇的情节框架", 60)],
             [("语言对标：动词精确度与句式多样性", 60), ("改写 1 篇语言", 60)],
             [("综合精改 1 篇并重写定稿", 90), ("个人失分归因结论", 30)],
         ]),
    dict(id="W-013", nameCn="续写·题材覆盖与限时提升", module="F", phase=4, days=3, difficulty="Advanced",
         prereq=["W-011", "W-012"], objective="覆盖人与动物/亲情/救援三类高频题材，把限时稳定在 28 分钟内。",
         skills=["F2.2.1", "F2.6.1"], estMin=360,
         assessment=("续写 3 篇（每类题材 1 篇）", "平均 ≥21/25，限时 ≤28 分钟"),
         plan=[
             [("题材 A（人与动物）限时成文 + 逐句改 + 素材归档", 120)],
             [("题材 B（亲情）限时成文 + 逐句改 + 素材归档", 120)],
             [("题材 C（救援/冒险）限时成文 + 三类题材通用情节库总结", 120)],
         ]),
    dict(id="R-010", nameCn="阅读·七选五与篇章结构强化", module="C", phase=4, days=2, difficulty="Advanced",
         prereq=["R-008"], objective="七选五稳定 ≥4/5，能画出篇章结构图辅助主旨题。",
         skills=["C6.1.1", "C7.1.2"], estMin=240,
         assessment=("七选五 3 篇", "每篇 ≥4/5"),
         plan=[
             [("篇章结构图绘制法", 40), ("七选五 2 篇 + 结构图", 80)],
             [("七选五 2 篇限时 + 归因", 80), ("易错类型统计", 40)],
         ]),
    dict(id="C-001", nameCn="阅读·篇章结构分析", module="C", phase=4, days=3, difficulty="Advanced",
         prereq=["R-009"], objective="用结构意识预判出题点，提升主旨与推理题稳定性。",
         skills=["C3.1.1", "C2.1.1"], estMin=360,
         assessment=("阅读 4 篇", "结构图 + 正确率 ≥85%"),
         plan=[
             [("说明文/议论文/记叙文三类结构模板", 45), ("2 篇结构分析", 75)],
             [("限时 4 篇 + 结构图", 90), ("出题点预判复盘", 30)],
             [("限时 4 篇 + 正确率曲线记录", 90), ("结论与调整建议", 30)],
         ]),
    dict(id="D-008", nameCn="完形·保温与错题重做", module="D", phase=4, days=3, difficulty="Intermediate",
         prereq=["D-007"], objective="完形保持 ≥12/15，历史错题连续两轮做对后划掉。",
         skills=["D1.1.1", "D2.2.1"], estMin=360,
         assessment=("完形 3 篇 + 错题重做", "≥12/15，错题二轮正确率 ≥90%"),
         plan=[
             [("每日 2 题保温 + 红标错题重做", 60), ("限时 1 篇（15 分钟）", 60)],
             [("每日 2 题保温 + 红标错题重做", 60), ("限时 1 篇 + 归因", 60)],
             [("每日 2 题保温 + 错题二轮验收", 60), ("限时 1 篇 + 弱项结论", 60)],
         ]),
    dict(id="L-001", nameCn="听力·场景与数字专项", module="G", phase=4, days=2, difficulty="Basic",
         prereq=["P0-003"], objective="数字计算与场景推断稳定得分，建立场景标志词库。",
         skills=["G1.1.1", "G1.2.1", "A4.1.1"], estMin=240,
         assessment=("听力 1 组 20 题", "≥16/20"),
         plan=[
             [("数字与计算类专练 + 换算词（half/twice/later/earlier）", 60), ("错题句跟读 3 遍", 60)],
             [("六类场景标志词听写 + 场景推断 20 题", 80), ("易错复盘（过度推断）", 40)],
         ]),
    dict(id="L-002", nameCn="听力·独白信息捕捉", module="G", phase=4, days=2, difficulty="Intermediate",
         prereq=["L-001"], objective="读题划关键词、听到即选，抓住结尾补充信息考点。",
         skills=["G1.5.1", "G1.3.1"], estMin=240,
         assessment=("听力 1 组 20 题", "≥17/20"),
         plan=[
             [("独白读题策略 + 结尾补充信息考点", 50), ("独白组限时训练 + 归因", 70)],
             [("转折定位（but/however 后是答案）专项", 50), ("整组限时 20 题", 70)],
         ]),
    dict(id="T-004", nameCn="阅读整卷限时（P4）", module="C", phase=4, days=4, difficulty="Advanced",
         prereq=["C-001", "R-010"], objective="阅读 50 分部分在 43 分钟内完成，正确率 ≥85%。",
         skills=["C1.1.1", "C2.1.1", "C3.1.1", "C6.1.1"], estMin=480,
         assessment=("阅读整组 50 分", "≥42.5/50"),
         plan=[
             [("限时整组（43 分钟）", 43), ("逐题归因", 77)],
             [("限时整组 + 与上组对比", 120)],
             [("限时整组 + 速度/正确率双曲线", 120)],
             [("弱题型定向加练 + 结论", 120)],
         ]),
    dict(id="T-005", nameCn="阶段测试 P4", module="I", phase=4, days=2, difficulty="Advanced",
         prereq=["T-004", "W-011"], objective="检验 P4 阶段目标：阅读提速与续写独立成文是否达标。",
         skills=["I2.1.1"], estMin=240,
         assessment=("客观题综合卷 + 续写 1 篇", "客观题 ≥92/110；续写 ≥20/25"),
         plan=[
             [("客观题综合卷限时", 90), ("续写限时 1 篇", 30)],
             [("逐题归因 + 是否进入 Remediation 判定", 90), ("写入 Change Log", 30)],
         ]),
    dict(id="F-006", nameCn="应用文·真题应用文", module="F", phase=4, days=4, difficulty="Intermediate",
         prereq=["F-005"], objective="真题应用文稳定 ≥12/15。",
         skills=["F1.4.1", "F1.3.1"], estMin=480,
         assessment=("真题应用文 4 篇", "平均 ≥12/15"),
         plan=[
             [("真题应用文 1 篇限时 + 逐点批改", 120)],
             [("真题应用文 1 篇 + 句式升级", 120)],
             [("真题应用文 1 篇 + 与范文对标", 120)],
             [("真题应用文 1 篇 + 个人模板定稿", 120)],
         ]),

    # ---------------- Phase 5：真题实战（36 天） ----------------
    dict(id="T-006", nameCn="真题·完形精做（近 5 年）", module="D", phase=5, days=7, difficulty="Advanced",
         prereq=["D-008"], objective="逐套吃干近 5 年新课标 I 卷完形，错题 100% 归因。",
         skills=["D1.1.1", "D1.2.1", "D1.3.1", "D1.4.1", "D2.2.1"], estMin=840,
         assessment=("真题完形 7 篇", "平均 ≥12/15，错题全部归因"),
         plan=[[("真题完形 1 篇精做（15 分钟）+ 逐空标线索 + 归因", 120)] for _ in range(7)]),
    dict(id="T-007", nameCn="真题·阅读精做（近 5 年）", module="C", phase=5, days=7, difficulty="Advanced",
         prereq=["T-004"], objective="逐篇精做真题阅读，定位长难句与出题点规律。",
         skills=["C1.1.1", "C2.1.1", "C3.1.1", "C4.1.1", "C5.1.1"], estMin=840,
         assessment=("真题阅读 7 天量", "正确率 ≥85%，长难句全部拆解"),
         plan=[[("真题阅读 4 篇（限时 28 分钟）+ 长难句拆解 + 归因", 120)] for _ in range(7)]),
    dict(id="T-008", nameCn="真题·语法填空精做", module="E", phase=5, days=4, difficulty="Advanced",
         prereq=["T-001"], objective="真题语法填空稳定 ≥13/15。",
         skills=["E1.1.1", "E1.2.1", "E1.3.1", "E2.1.1", "E2.2.1", "E2.3.1"], estMin=480,
         assessment=("真题语法填空 4 篇", "平均 ≥13/15"),
         plan=[[("真题语法填空 3 篇限时 + 逐空归因到考点编号", 120)] for _ in range(4)]),
    dict(id="T-009", nameCn="真题·写作实训", module="F", phase=5, days=5, difficulty="Advanced",
         prereq=["F-006", "W-011"], objective="真题应用文与续写各达成个人目标线。",
         skills=["F1.4.1", "F2.2.1", "F2.5.1"], estMin=600,
         assessment=("真题写作 5 篇", "应用文 ≥12/15，续写 ≥21/25"),
         plan=[[("真题应用文 1 篇 + 真题续写 1 篇（限时）+ 逐句改", 120)] for _ in range(5)]),
    dict(id="T-010", nameCn="真题·听力", module="G", phase=5, days=3, difficulty="Intermediate",
         prereq=["L-002"], objective="真题听力稳定 ≥24/30。",
         skills=["G1.1.1", "G1.3.1", "G1.5.1"], estMin=360,
         assessment=("真题听力 3 组", "平均 ≥24/30"),
         plan=[[("真题听力 1 组限时 + 错题句跟读 + 场景词补录", 120)] for _ in range(3)]),
    dict(id="T-011", nameCn="真题·错题归因与清零", module="I", phase=5, days=5, difficulty="Advanced",
         prereq=["T-006", "T-007", "T-008"], objective="真题错题全部归因并完成第一轮清零。",
         skills=["I3.1.1"], estMin=600,
         assessment=("错题清零清单", "红标错题二轮正确率 ≥90%"),
         plan=[
             [("真题错题全量分类统计（按模块 × 错误类型）", 120)],
             [("红标错题重做第 1 组", 120)],
             [("红标错题重做第 2 组", 120)],
             [("黄标错题重做 + 错因标签复核", 120)],
             [("清零验收 + 遗留问题写入 Change Log", 120)],
         ]),
    dict(id="T-012", nameCn="真题·整卷限时", module="I", phase=5, days=5, difficulty="Advanced",
         prereq=["T-010"], objective="真题整卷在 120 分钟内完成，客观题 ≥95/110。",
         skills=["I2.1.1", "H1.1.1"], estMin=600,
         assessment=("真题整卷 2 套", "客观题 ≥95/110"),
         plan=[
             [("真题整卷限时 120 分钟", 120)],
             [("整卷逐题归因 + 时间分配复盘", 120)],
             [("真题整卷限时 120 分钟", 120)],
             [("整卷归因 + 与上套对比", 120)],
             [("时间分配与答题顺序结论定稿", 120)],
         ]),

    # ---------------- Phase 6：综合强化 + 全真模考（36 天） ----------------
    dict(id="T-013", nameCn="全真模考（6 次）", module="I", phase=6, days=12, difficulty="Advanced",
         prereq=["T-012"], objective="6 次全真模考稳定到 ≥120 总分，写作 ≥28。",
         skills=["I3.2.1", "H1.1.1", "H2.1.1"], estMin=1440,
         assessment=("全真模考 6 次", "总分 ≥120，写作 ≥28，对照里程碑 ±3 分"),
         plan=[[("全真模考第 %d 次（120 分钟，含写作）+ 当次即时归因" % (i // 2 + 1), 120)] for i in range(12)]),
    dict(id="T-014", nameCn="模考错题回炉", module="I", phase=6, days=6, difficulty="Advanced",
         prereq=["T-013"], objective="每次模考后 24 小时内完成错题回炉，防止同类错误重复。",
         skills=["I3.1.1", "D2.2.1"], estMin=720,
         assessment=("回炉验收", "同类错误连续两次模考下降"),
         plan=[[("当次模考错题重做 + 错误模式统计 + 定向加练", 120)] for _ in range(6)]),
    dict(id="T-015", nameCn="弱项清零专项", module="I", phase=6, days=6, difficulty="Advanced",
         prereq=["T-014"], objective="按个人最弱 2 项（完形/续写）做定向清零。",
         skills=["D1.1.1", "F2.2.1", "F2.5.1"], estMin=720,
         assessment=("弱项专项 6 天", "完形 ≥13/15；续写 ≥22/25"),
         plan=[
             [("完形最弱线索专项 + 1 篇限时", 120)],
             [("续写情节方向专项 + 1 篇限时", 120)],
             [("完形限时 2 篇 + 归因", 120)],
             [("续写语言硬伤专项 + 1 篇", 120)],
             [("完形 + 续写联合限时", 120)],
             [("弱项清零验收与结论", 120)],
         ]),
    dict(id="T-016", nameCn="高频错点回看", module="I", phase=6, days=5, difficulty="Advanced",
         prereq=["T-014"], objective="把手册考点与个人错题清单做最后一轮系统性回看。",
         skills=["I3.1.1"], estMin=600,
         assessment=("错点清单", "清单全部过一遍，无未处理项"),
         plan=[[("高频错点清单分组回看（每天 1 组）+ 对应小练", 120)] for _ in range(5)]),
    dict(id="T-017", nameCn="时间分配与答题策略", module="H", phase=6, days=3, difficulty="Intermediate",
         prereq=["T-012"], objective="固化 120 分钟时间分配与答题顺序，预留涂卡与检查时间。",
         skills=["H1.1.1", "H1.2.1"], estMin=360,
         assessment=("策略演练", "整卷按分配完成且不超时"),
         plan=[
             [("时间分配方案：听力20 + 阅读35 + 七选五8 + 完形15 + 语法10 + 写作32", 60), ("按方案限时演练", 60)],
             [("答题顺序与止损线演练", 60), ("超时点复盘", 60)],
             [("调整后方案再演练 1 次", 120)],
         ]),
    dict(id="T-018", nameCn="素材本与辨析组最后一轮", module="A", phase=6, days=4, difficulty="Basic",
         prereq=["W-010"], objective="素材本四类归档与 20 组辨析组完成最后一轮背诵。",
         skills=["F2.6.1", "A1.2.1", "A1.3.1"], estMin=480,
         assessment=("抽查", "素材本 ≥90%，辨析组 ≥90%"),
         plan=[
             [("素材本动作/情感类回背 + 抽查", 120)],
             [("素材本环境/升华类回背 + 抽查", 120)],
             [("20 组辨析组回背 + 对比句默写", 120)],
             [("动词短语归组回背 + 综合抽查", 120)],
         ]),

    # ---------------- Phase 7：考前调频（14 天） ----------------
    dict(id="P7-001", nameCn="考前调频·保持手感", module="I", phase=7, days=6, difficulty="Basic",
         prereq=["T-013"], objective="每日 1 篇旧题保持手感，不刷新题；回背素材本；生物钟调至 15:00–17:00。",
         skills=["H2.1.1"], estMin=540,
         assessment=("调频周检查", "红标错题清零；素材本 30 句过关"),
         plan=[
             [("旧题 1 篇保持手感（不刷新题）", 60), ("素材本回背 15 句 + 辨析组轻松过", 30)],
             [("旧题 1 篇 + 错题本红标清零第 1 组", 60), ("素材本回背 15 句", 30)],
             [("旧题 1 篇 + 红标清零第 2 组", 60), ("主观感受与状态记录", 30)],
             [("旧题 1 篇 + 写作素材 30 句过关", 60), ("作息与考场流程准备", 30)],
             [("旧题 1 篇 + 15:00–17:00 时段模拟", 60), ("轻量回顾错题清单", 30)],
             [("旧题 1 篇 + 全清单最后过一遍", 60), ("早睡早起、按高考作息", 30)],
         ]),
    dict(id="P7-002", nameCn="缓冲周·保持状态", module="I", phase=7, days=7, difficulty="Basic",
         prereq=["P7-001"], objective="不排新任务，只回顾错题红标与素材本；踏点看考场。",
         skills=["H2.1.1"], estMin=420,
         assessment=("缓冲周检查", "状态稳定，无新错题"),
         plan=[
             [("错题本红标题回顾（只读不做新题）", 45), ("素材本轻松过", 15)],
             [("辨析组轻松过 + 主观感受记录", 60)],
             [("写作素材与升华句回背", 60)],
             [("考场踏点与路线确认", 60)],
             [("15:00–17:00 时段做 1 篇旧题找节奏", 60)],
             [("全清单最后过一遍 + 早睡", 60)],
             [("轻量回顾 + 心态调整，不再做题", 60)],
         ]),
]

# ==========================================================================
# 4. 每日固定四块（按 Phase 重新分配，体现"时间随阶段自动调整"）
# ==========================================================================

# 每 Phase 的四块时长（分钟），总和 = 300（5 小时）
PHASE_TIME = {
    0: {"vocab": 50, "main": 130, "second": 60, "evening": 60},
    1: {"vocab": 60, "main": 120, "second": 60, "evening": 60},
    2: {"vocab": 55, "main": 120, "second": 65, "evening": 60},
    3: {"vocab": 50, "main": 120, "second": 65, "evening": 65},
    4: {"vocab": 45, "main": 120, "second": 70, "evening": 65},
    5: {"vocab": 40, "main": 120, "second": 70, "evening": 70},
    6: {"vocab": 35, "main": 125, "second": 70, "evening": 70},
    7: {"vocab": 30, "main": 90,  "second": 90, "evening": 90},
}

# 词汇轮次（三轮 + 真题高频轮）
VOCAB_ROUNDS = [
    {"round": 1, "weeks": "W2–W13", "desc": "一轮：新词 40/日 + 复习 80/日；周六辨析组 E1–E6 滚动"},
    {"round": 2, "weeks": "W14–W24", "desc": "二轮：每日 80 词快速过 + 辨析组 E7–E12；周中听写 1 次 50 词"},
    {"round": 3, "weeks": "W25–W30", "desc": "三轮：真题高频词 + 错题生词本 60/日；每周听写 1 次"},
    {"round": 4, "weeks": "W31–W38", "desc": "四轮：只背辨析组 + 素材本 + 错题生词 40/日，保状态"},
]

# 每周主题（用于 week 卡片与周日自测达标线）
WEEK_THEMES = {
    1:  ("基础诊断", "完成诊断卷并生成能力基线"),
    2:  ("语法填空·时态语态 + 句子结构", "语法填空 ≥12/15；从句 20 题 ≥80%"),
    3:  ("语法填空·非谓语 + 时态语态", "非谓语 25 题 ≥80%；语法填空 ≥12/15"),
    4:  ("语法填空·词性转换 + 冠词介词", "语法填空 ≥12/15"),
    5:  ("语法填空·代词连接词 + 并列逻辑", "语法填空 ≥12/15"),
    6:  ("应用文五类信函 + 句式升级", "应用文 ≥11/15"),
    7:  ("阅读·细节理解（定位 + 陷阱）", "细节题 12 题 ≥80%"),
    8:  ("阅读·推理判断 + 主旨标题", "推理 ≥75%，主旨 ≥80%"),
    9:  ("阅读·词义猜测 + 作者态度", "猜词/态度 ≥80%"),
    10: ("七选五·逻辑衔接 + 代词指代", "七选五每篇 ≥4/5"),
    11: ("完形·词汇复现 + 逻辑线索", "完形 ≥12/15"),
    12: ("完形·情感线索 + 搭配 + 阅读综合", "完形 ≥12/15；阅读 ≥80%"),
    13: ("完形·线索混合整篇实训", "完形平均 ≥12/15"),
    14: ("完形·错误模式识别", "指出最弱线索并给出对策"),
    15: ("阅读速度 + 长难句", "7 分钟/篇且 ≥80%"),
    16: ("续写·读透原文 + 情节设计", "情节框架合格，伏笔回收"),
    17: ("续写·动作与情感描写", "升级 15 句无语法错"),
    18: ("续写·硬伤自查 + 素材本 + 应用文实战", "应用文 ≥11/15"),
    19: ("续写·独立成文（1–4 篇）", "每篇 ≥19/25"),
    20: ("续写·独立成文（5–8 篇）", "平均 ≥20/25"),
    21: ("续写·对照范文精改 + 七选五强化", "精改 3 篇，七选五 ≥4/5"),
    22: ("阅读篇章结构 + 完形保温", "阅读 ≥85%；完形 ≥12/15"),
    23: ("听力专项 + 阅读整卷限时", "听力 ≥17/20；阅读 ≥42.5/50"),
    24: ("阶段测试 P4 + 真题应用文", "客观题 ≥92/110；续写 ≥20/25"),
    25: ("真题·完形 + 阅读精做（上）", "真题完形 ≥12/15"),
    26: ("真题·完形 + 阅读精做（下）", "真题阅读 ≥85%"),
    27: ("真题·语法填空 + 写作实战", "语法填空 ≥13/15"),
    28: ("真题·听力 + 错题清零", "听力 ≥24/30；红标二轮 ≥90%"),
    29: ("真题·错题清零 + 整卷限时", "客观题 ≥95/110"),
    30: ("真题·整卷限时 + 阶段测试", "客观题 ≥95/110"),
    31: ("全真模考（1–2 次）+ 错题回炉", "总分 ≥118"),
    32: ("全真模考（3–4 次）+ 弱项清零", "总分 ≥120"),
    33: ("全真模考（5 次）+ 高频错点回看", "总分 ≥122"),
    34: ("全真模考（6 次）+ 弱项清零", "总分 ≥122，写作 ≥28"),
    35: ("时间分配定型 + 错点回看", "整卷不超时"),
    36: ("素材本/辨析组最后一轮 + 阶段测试 P6", "素材本 ≥90%，辨析组 ≥90%"),
    37: ("考前调频", "红标清零，素材本 30 句过关"),
    38: ("缓冲周保持状态", "状态稳定，不刷新题"),
}

# 错题类型（§12）
ERROR_TYPES = [
    ("Vocabulary", "词汇"),
    ("Grammar", "语法"),
    ("Reading", "阅读"),
    ("Logic", "逻辑"),
    ("Carelessness", "粗心"),
    ("Misunderstanding", "理解偏差"),
    ("TimeManagement", "时间管理"),
    ("Strategy", "策略"),
    ("WritingExpression", "写作表达"),
    ("Other", "其他"),
]

# 知识点掌握状态（§33）
MASTERY_STATES = [
    ("NOT_STARTED", "未开始"),
    ("LEARNING", "学习中"),
    ("WEAK", "薄弱"),
    ("UNSTABLE", "不稳定"),
    ("MASTERED", "掌握"),
    ("REVIEW", "等待复习"),
    ("REINFORCEMENT", "强化训练"),
]

# 学习状态（§20）
STUDY_STATUS = [
    ("ON_TRACK", "正常"),
    ("AHEAD", "领先"),
    ("BEHIND", "落后"),
    ("AT_RISK", "有风险"),
    ("RECOVERY", "恢复阶段"),
]

# 间隔复习默认间隔（§11）
REVIEW_INTERVALS = [0, 1, 3, 7, 14, 30, 60]

# 能力维度（§14）
SKILL_DIMENSIONS = [
    ("Vocabulary", "词汇"), ("Grammar", "语法"), ("Reading", "阅读"),
    ("Cloze", "完形"), ("GrammarFilling", "语法填空"), ("Writing", "写作"),
    ("Listening", "听力"), ("Speed", "速度"), ("Accuracy", "准确率"),
    ("TestStrategy", "考试策略"),
]

# ==========================================================================
# 5. 学生档案初始值（未知项标 [DEFAULT]，待新数据修正）
# ==========================================================================

STUDENT_PROFILE = {
    "province": "福建省",
    "city": "福州市",
    "examMode": "3+1+2 新高考 · 英语使用新课标 I 卷",
    "grade": "高三（复读）",
    "examDate": "2027-06-08",
    "daysToExam": 269,
    "currentScore": 95,
    "lastExamScore": 95,
    "lastExamNote": "福州高三适应性练习（2026-08）",
    "targetScore": 120,
    "dailyMinutes": 300,
    "weeklyDays": 6,
    "vocabSize": "约 2500–2800（3500 词掌握率约 65%）",
    "vocabSource": "《02 标准版FREE高考英语700基础词汇表》+ 高考 3500 词表",
    "textbook": "人教版新课标（[DEFAULT] 未确认，可后续修正）",
    "schoolSync": "无强制同步要求（[DEFAULT]）",
    "needRealPapers": True,
    "needWritingSpecial": True,
    "needListening": True,   # 新课标 I 卷听力 30 分计入总分
    "firstRoundDone": "W6 末（约 2026-10-24）",
    "weakest": ["完形填空", "读后续写"],
    "strongest": ["语法填空（规律性强，性价比最高）", "听力（与投入成正比）"],
    "biggestDifficulty": "词汇不牢是第一瓶颈；完形缺少「找线索」纪律；续写情节易跑偏、描写干瘪",
    "readingLevel": "中等（细节题尚可，推理与主旨不稳）",
    "grammarLevel": "中等偏下（非谓语、从句薄弱）",
    "writingLevel": "偏弱（应用文格式可速成；续写 12–15/25）",
    "listeningLevel": "中等（[DEFAULT] 估 20/30）",
    "defaults": ["textbook", "schoolSync", "listeningLevel"],
    "source": "[E1][E2][E3][E4] 用户自有档案与试卷核验",
}

# 阶段里程碑（§16 / 手册）
MILESTONES = [
    {"id": "M1", "phase": 1, "date": "2026-10-25", "day": 43,  "objective": 75, "writing": 24, "total": 100},
    {"id": "M2", "phase": 2, "date": "2026-12-06", "day": 85,  "objective": 85, "writing": 26, "total": 112},
    {"id": "M3", "phase": 3, "date": "2027-01-17", "day": 127, "objective": 88, "writing": 27, "total": 116},
    {"id": "M4", "phase": 4, "date": "2027-02-28", "day": 169, "objective": 92, "writing": 28, "total": 120},
    {"id": "M5", "phase": 5, "date": "2027-04-11", "day": 211, "objective": 95, "writing": 29, "total": 124},
    {"id": "M6", "phase": 6, "date": "2027-05-23", "day": 253, "objective": 98, "writing": 30, "total": 128},
]

# 数据来源登记（§35）
SOURCES = [
    {"id": "E1", "title": "2026-2027学年福州市高三年级适应性练习·英语（试卷本体）",
     "date": "2026-08", "url": "本地文件", "region": "福建省福州市", "topic": "试卷结构、分值与题号核验",
     "applicable": True,
     "note": "核验：150 分 / 120 分钟；听力 30 分（两节，1.5 分/题）；阅读第一节末题为第 35 题"},
    {"id": "E2", "title": "《2027高考英语考点手册与执行计划（新课标 I 卷）》",
     "date": "2026-09", "url": "本地文件", "region": "新课标 I 卷", "topic": "考点体系、模块分值、训练法",
     "applicable": True, "note": "模块划分与 [E1] 一致"},
    {"id": "E3", "title": "《2027高考英语执行计划表.xlsx》", "date": "2026-09", "url": "本地文件",
     "region": "新课标 I 卷", "topic": "38 周计划与达标线", "applicable": True, "note": "38 周阶段计划与重点题型节奏参考"},
    {"id": "E4", "title": "《02 标准版FREE高考英语700基础词汇表》", "date": "2025-11", "url": "本地文件",
     "region": "通用", "topic": "词汇一轮主教材", "applicable": True, "note": "700 基础词，作为词汇打卡主表"},
    {"id": "U1", "title": "2027 年高考英语是否有政策性变化（官方文件）", "date": "—", "url": "—",
     "region": "全国 / 福建", "topic": "政策核查", "applicable": False,
     "note": "UNVERIFIED：本机无网络，未联网核实官方文件。按试卷本体结构执行；如官方发布新政，走 Level 4 变更流程。"},
]
