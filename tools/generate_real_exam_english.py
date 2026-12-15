# -*- coding: utf-8 -*-
"""
Scratch script to assemble the English Real Exam Question Pool (81 questions).
Target: content/question_bank/english/real_exam_pool.json
"""

import json
import os

questions = [
    # =========================================================================
    # Group 1: 2024年新高考全国 Ⅰ 卷 语篇语法填空（第 56–65 题，共 10 题）
    # =========================================================================
    {
        "id": "REAL-ENG-2024-N1-GRAM01",
        "subject": "english",
        "knowledge_id": "FILL-0005",
        "secondary_ids": ["GRAM-0501"],
        "tags": ["新高考全国I卷真题", "语法填空", "词性转换", "名词作定语"],
        "year": 2024,
        "source": "2024年新高考全国Ⅰ卷英语语法填空第56题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nThe latest ______ (engineer) techniques are used to create a protective, functional structure that is also beautiful.",
        "options": [],
        "answer": "engineering",
        "analysis": [
            "第一步（句法功能分析）：空后紧跟名词 techniques（技术），空前有形容词最高级 The latest，此处需要名词作定语修饰 techniques，构成常见复合概念工程技术。",
            "第二步（词性转换规则）：动词/名词 engineer 派生出的学科及技术领域名词为 engineering（工程、工程学）。engineering techniques 意为‘工程技术’，符合语境。"
        ],
        "is_good_question": True,
        "good_question_reason": "精准考查名词作定语修饰名词的常见构词搭配，破除只记形容词作定语的定势思维。"
    },
    {
        "id": "REAL-ENG-2024-N1-GRAM02",
        "subject": "english",
        "knowledge_id": "FILL-0005",
        "secondary_ids": ["GRAM-0501"],
        "tags": ["新高考全国I卷真题", "语法填空", "词性转换", "形容词后缀"],
        "year": 2024,
        "source": "2024年新高考全国Ⅰ卷英语语法填空第57题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nThe latest engineering techniques are used to create a protective ______ (function) structure that is also beautiful.",
        "options": [],
        "answer": "functional",
        "analysis": [
            "第一步（修饰关系判断）：空后为名词 structure（结构），空前有形容词 protective（保护性的），此处需要填入形容词与 protective 并列修饰 structure。",
            "第二步（词性转换）：名词 function 的形容词形式为 functional（功能性的、起作用的），functional structure 意为‘具有实用功能的结构’。"
        ],
        "is_good_question": True,
        "good_question_reason": "考查名词向形容词的后缀派生（-al），引导关注句式修饰链条与并列形容词形态。"
    },
    {
        "id": "REAL-ENG-2024-N1-GRAM03",
        "subject": "english",
        "knowledge_id": "FILL-0004",
        "secondary_ids": ["GRAM-0105"],
        "tags": ["新高考全国I卷真题", "语法填空", "非谓语动词", "动词不定式", "目的状语"],
        "year": 2024,
        "source": "2024年新高考全国Ⅰ卷英语语法填空第58题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nThe Glasshouse opens on warm days ______ (give) the inside plants sun and ventilation.",
        "options": [],
        "answer": "to give",
        "analysis": [
            "第一步（谓语与非谓语界定）：句子已有主谓结构 The Glasshouse opens，且后文无并列连词，此处动词 give 必须使用非谓语形式。",
            "第二步（语义逻辑判定）：温室在温暖天气打开的意图是为了给内部植物提供阳光与通风，表示明确目的，应用动词不定式 to give 作目的状语。"
        ],
        "is_good_question": True,
        "good_question_reason": "典型目的状语考查，考查主干动词与目的意图的非谓语衔接。"
    },
    {
        "id": "REAL-ENG-2024-N1-GRAM04",
        "subject": "english",
        "knowledge_id": "FILL-0004",
        "secondary_ids": ["GRAM-0109"],
        "tags": ["新高考全国I卷真题", "语法填空", "非谓语动词", "过去分词", "系表结构"],
        "year": 2024,
        "source": "2024年新高考全国Ⅰ卷英语语法填空第59题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nThen in colder weather, the structure stays ______ (close) to protect plants.",
        "options": [],
        "answer": "closed",
        "analysis": [
            "第一步（系表结构识别）：stays 在此处为连系动词，表示‘保持某种状态’，后接形容词或过去分词作表语。",
            "第二步（分词转化形容词）：动词 close 的过去分词 closed 已转化为常用形容词，意为‘闭合的、关闭着的’，stay closed 意为‘保持闭合状态’以保护植物。"
        ],
        "is_good_question": True,
        "good_question_reason": "考查系动词 stay 与分词转化形容词的搭配，兼顾动作与状态的区别。"
    },
    {
        "id": "REAL-ENG-2024-N1-GRAM05",
        "subject": "english",
        "knowledge_id": "FILL-0002",
        "secondary_ids": ["GRAM-0005", "GRAM-0013"],
        "tags": ["新高考全国I卷真题", "语法填空", "动词时态", "一般现在时", "主谓一致"],
        "year": 2024,
        "source": "2024年新高考全国Ⅰ卷英语语法填空第60题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nFurther, the Silk Route Garden around the greenhouse ______ (walk) visitors through a journey influenced by the ancient Silk Road.",
        "options": [],
        "answer": "walks",
        "analysis": [
            "第一步（主语与谓语识别）：句子主语为 the Silk Route Garden（单数名词短语），介词短语 around the greenhouse 为后置定语，空格处缺少整句谓语动词。",
            "第二步（时态与主谓一致）：全文客观介绍温室与花园的常态游览路线，采用一般现在时；主语为单数第三人称，故动词 walk 用第三人称单数形式 walks（及物用法，意为带领、引导漫步）。"
        ],
        "is_good_question": True,
        "good_question_reason": "walk 及物用法考查，结合后置定语干扰下的主谓一致判断。"
    },
    {
        "id": "REAL-ENG-2024-N1-GRAM06",
        "subject": "english",
        "knowledge_id": "FILL-0008",
        "secondary_ids": ["GRAM-0301"],
        "tags": ["新高考全国I卷真题", "语法填空", "冠词", "定冠词", "固定搭配"],
        "year": 2024,
        "source": "2024年新高考全国Ⅰ卷英语语法填空第61题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入 1 个适当的单词：\nThe trading routes between Asia and Europe brought silk and spices as well as many plant species to Britain for ______ first time.",
        "options": [],
        "answer": "the",
        "analysis": [
            "第一步（语境与短语搭配）：句意表示‘亚欧贸易通道首次将丝绸、香料以及许多植物物种带到了英国’。",
            "第二步（冠词规则）：序数词 first 前通常加定冠词 the，固定短语 for the first time 意为‘第一次、首次’，故填定冠词 the。"
        ],
        "is_good_question": True,
        "good_question_reason": "高频固定搭配与序数词特制定冠词的综合考查。"
    },
    {
        "id": "REAL-ENG-2024-N1-GRAM07",
        "subject": "english",
        "knowledge_id": "FILL-0007",
        "secondary_ids": [],
        "tags": ["新高考全国I卷真题", "语法填空", "名词单复数", "熟词生义"],
        "year": 2024,
        "source": "2024年新高考全国Ⅰ卷英语语法填空第62题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nThese plants included modern Western ______ (favorite) such as rosemary, lavender and fennel.",
        "options": [],
        "answer": "favorites",
        "analysis": [
            "第一步（词性与意义识别）：favorite 在此处用作可数名词，意为‘特别喜爱的人或物’。",
            "第二步（单复数判断）：后文列举了三种植物（rosemary, lavender and fennel），且主语为 These plants，说明指代多种植物类别，应用可数名词复数形式 favorites（英式拼写 favourites 亦可）。"
        ],
        "is_good_question": True,
        "good_question_reason": "考查 favorite 从形容词到名词的词义扩展，结合后文举例判断复数。"
    },
    {
        "id": "REAL-ENG-2024-N1-GRAM08",
        "subject": "english",
        "knowledge_id": "FILL-0009",
        "secondary_ids": ["GRAM-0304"],
        "tags": ["新高考全国I卷真题", "语法填空", "介词", "固定搭配"],
        "year": 2024,
        "source": "2024年新高考全国Ⅰ卷英语语法填空第63题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入 1 个适当的单词：\nIt stands ______ a crowning achievement in contemporary design, to house the flora of sub-tropical south-west China...",
        "options": [],
        "answer": "as",
        "analysis": [
            "第一步（固定搭配识别）：stand as 为固定短语，意为‘作为……而矗立 / 堪称……’。",
            "第二步（成分分析）：空后紧跟名词短语 a crowning achievement（一项巅峰成就），缺少介词引导身份或地位，介词 as 表示‘作为’，故填 as。"
        ],
        "is_good_question": True,
        "good_question_reason": "直击新高考对介词精准搭配与引申语境的考查。"
    },
    {
        "id": "REAL-ENG-2024-N1-GRAM09",
        "subject": "english",
        "knowledge_id": "FILL-0011",
        "secondary_ids": ["GRAM-0201"],
        "tags": ["新高考全国I卷真题", "语法填空", "定语从句", "关系代词"],
        "year": 2024,
        "source": "2024年新高考全国Ⅰ卷英语语法填空第64题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入 1 个适当的单词：\n...at the end of a path retracing the steps along the Silk Route, from temperate Europe and across mountains, arid lands and high pastures ______ brought the plants from their native habitat in Asia...",
        "options": [],
        "answer": "that",
        "analysis": [
            "第一步（从句结构划分）：分析句子结构，空格后为谓语动词 brought，缺少主语，此处为一个定语从句。",
            "第二步（关系词选用）：先行词为前面的整条丝路路径及旅途历程（path / steps），在定语从句中充当主语，应用关系代词 that 或 which 引导。"
        ],
        "is_good_question": True,
        "good_question_reason": "长难修饰成分中定语从句关系代词的准确捕捉，突破后置介词短语干扰。"
    },
    {
        "id": "REAL-ENG-2024-N1-GRAM10",
        "subject": "english",
        "knowledge_id": "FILL-0005",
        "secondary_ids": ["GRAM-0501"],
        "tags": ["新高考全国I卷真题", "语法填空", "词性转换", "名词后缀"],
        "year": 2024,
        "source": "2024年新高考全国Ⅰ卷英语语法填空第65题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\n...to come to define much of the ______ (rich) and glory of gardening in England.",
        "options": [],
        "answer": "richness",
        "analysis": [
            "第一步（句法成分识别）：空前有定冠词 the，空后有 and glory of gardening 并列结构，缺少名词与 glory 并列作为 define 的宾语。",
            "第二步（词性转换）：形容词 rich 派生出的不可数名词为 richness（丰富性、丰饶），与 glory（辉煌）形成完美语义对称。"
        ],
        "is_good_question": True,
        "good_question_reason": "考查抽象名词后缀 -ness 的词性转换与并列语义对称法则。"
    },

    # =========================================================================
    # Group 2: 2023年新高考全国 Ⅰ 卷 语篇语法填空（第 56–65 题，共 10 题）
    # =========================================================================
    {
        "id": "REAL-ENG-2023-N1-GRAM01",
        "subject": "english",
        "knowledge_id": "FILL-0005",
        "secondary_ids": ["GRAM-0501"],
        "tags": ["新高考全国I卷真题", "语法填空", "词性转换", "形容词定语"],
        "year": 2023,
        "source": "2023年新高考全国Ⅰ卷英语语法填空第56题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nXiao long bao (soup dumplings), those amazing constructions of delicate dumpling wrappers, encasing hot, ______ (taste) soup and sweet, fresh meat, are far and away my favorite Chinese street food.",
        "options": [],
        "answer": "tasty",
        "analysis": [
            "第一步（成分分析）：空处位于形容词 hot 和名词 soup 之间，修饰名词 soup，需用 taste 的形容词形式。",
            "第二步（词形派生）：动词/名词 taste 派生的形容词为 tasty（美味可口的），用来修饰热气腾腾的鲜汤。"
        ],
        "is_good_question": True,
        "good_question_reason": "考查美食描述情境下动词/名词向形容词的词性转化。"
    },
    {
        "id": "REAL-ENG-2023-N1-GRAM02",
        "subject": "english",
        "knowledge_id": "FILL-0004",
        "secondary_ids": ["GRAM-0103"],
        "tags": ["新高考全国I卷真题", "语法填空", "非谓语动词", "动词不定式", "疑问词+不定式"],
        "year": 2023,
        "source": "2023年新高考全国Ⅰ卷英语语法填空第57题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nTo eat one, you have to decide whether ______ (bite) a small hole in it first, releasing the steam and risking a spill, or to put the whole dumpling in your mouth...",
        "options": [],
        "answer": "to bite",
        "analysis": [
            "第一步（句型结构识别）：句型结构为 decide whether to do sth.（决定是否做某事），此处 whether to bite 与后文 or to put 构成平衡对称结构。",
            "第二步（非谓语形态）：whether 后接动词不定式 to bite，构成‘连接词+不定式’作宾语的规范用法。"
        ],
        "is_good_question": True,
        "good_question_reason": "whether ... or 并列不定式平行结构考查，强化句式对称意识。"
    },
    {
        "id": "REAL-ENG-2023-N1-GRAM03",
        "subject": "english",
        "knowledge_id": "FILL-0012",
        "secondary_ids": ["GRAM-0003"],
        "tags": ["新高考全国I卷真题", "语法填空", "并列连词", "固定搭配"],
        "year": 2023,
        "source": "2023年新高考全国Ⅰ卷英语语法填空第58题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入 1 个适当的单词：\nTo eat one, you have to decide whether to bite a small hole in it first, releasing the steam and risking a spill, ______ to put the whole dumpling in your mouth...",
        "options": [],
        "answer": "or",
        "analysis": [
            "第一步（搭配识别）：句中出现了 whether ... or ...（是……还是……）的选择型并列连词搭配。",
            "第二步（语义推导）：前有 whether to bite，后有 to put，二者为吃小笼包的两种选择方式，因此填连词 or。"
        ],
        "is_good_question": True,
        "good_question_reason": "考查 whether ... or 经典选择并列句式的辨识与运用。"
    },
    {
        "id": "REAL-ENG-2023-N1-GRAM04",
        "subject": "english",
        "knowledge_id": "FILL-0004",
        "secondary_ids": ["GRAM-0109"],
        "tags": ["新高考全国I卷真题", "语法填空", "非谓语动词", "过去分词", "分词作定语"],
        "year": 2023,
        "source": "2023年新高考全国Ⅰ卷英语语法填空第59题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nShanghai may be the ______ (recognize) home of the soup dumplings, but food historians will actually point you to the neighboring canal town of Nanxiang as Xiao long bao's birthplace.",
        "options": [],
        "answer": "recognized",
        "analysis": [
            "第一步（逻辑关系分析）：动词 recognize 与被修饰名词 home（发源地、故乡）之间是被动关系，即‘被大家公认的发源地’。",
            "第二步（过去分词作定语）：被动且状态已确立，用过去分词 recognized 作前置定语，the recognized home 意为‘公认的发源地’。"
        ],
        "is_good_question": True,
        "good_question_reason": "过去分词转化形容词修饰核心名词，兼顾被动含义与习惯表达。"
    },
    {
        "id": "REAL-ENG-2023-N1-GRAM05",
        "subject": "english",
        "knowledge_id": "FILL-0009",
        "secondary_ids": ["GRAM-0304"],
        "tags": ["新高考全国I卷真题", "语法填空", "介词", "固定短语"],
        "year": 2023,
        "source": "2023年新高考全国Ⅰ卷英语语法填空第60题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入 1 个适当的单词：\nThere you will find them prepared differently — more dumpling and less soup, and the wrappers are pressed ______ hand rather than rolled.",
        "options": [],
        "answer": "by",
        "analysis": [
            "第一步（固定短语识别）：by hand 是表示制作方式的经典固定短语，意为‘用手工、靠双手’。",
            "第二步（对比逻辑核对）：与后文的 rather than rolled（而非机器擀出）形成工艺对比，故填介词 by。"
        ],
        "is_good_question": True,
        "good_question_reason": "方式介词短语 by hand 的纯正高考语境再现。"
    },
    {
        "id": "REAL-ENG-2023-N1-GRAM06",
        "subject": "english",
        "knowledge_id": "FILL-0004",
        "secondary_ids": ["GRAM-0104", "GRAM-0011"],
        "tags": ["新高考全国I卷真题", "语法填空", "非谓语动词", "不定式被动语态"],
        "year": 2023,
        "source": "2023年新高考全国Ⅰ卷英语语法填空第61题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nNanxiang aside, the best Xiao long bao have a fine skin, allowing them ______ (lift) out of the steamer basket without tearing...",
        "options": [],
        "answer": "to be lifted",
        "analysis": [
            "第一步（动词句型判定）：allow sb./sth. to do sth. 为固定搭配，代词 them 指代小笼包，作 allow 的宾语，其后需接带 to 的不定式作宾语补足语。",
            "第二步（语态判断）：小笼包（them）与夹起（lift）之间是被动关系（小笼包被从蒸屉中夹起），因此必须使用动词不定式的被动语态 to be lifted。"
        ],
        "is_good_question": True,
        "good_question_reason": "考查 allow sb. to do 句型中复合宾语的被动语态转换，难度高且辨识度强。"
    },
    {
        "id": "REAL-ENG-2023-N1-GRAM07",
        "subject": "english",
        "knowledge_id": "FILL-0010",
        "secondary_ids": ["GRAM-0302"],
        "tags": ["新高考全国I卷真题", "语法填空", "代词", "物主代词"],
        "year": 2023,
        "source": "2023年新高考全国Ⅰ卷英语语法填空第62题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\n...allowing them to be lifted out of the steamer basket without tearing or spilling any of ______ (they) contents.",
        "options": [],
        "answer": "their",
        "analysis": [
            "第一步（成分分析）：空后为名词 contents（汤汁与内容馅料），空处需要用代词作定语修饰 contents。",
            "第二步（代词形式推导）：人称代词 they 的形容词性物主代词为 their（它们的），指代前文复数小笼包的汤汁馅料，故填 their。"
        ],
        "is_good_question": True,
        "good_question_reason": "考查代词所有格的指代一致性与修饰关系。"
    },
    {
        "id": "REAL-ENG-2023-N1-GRAM08",
        "subject": "english",
        "knowledge_id": "FILL-0008",
        "secondary_ids": ["GRAM-0301"],
        "tags": ["新高考全国I卷真题", "语法填空", "冠词", "不定冠词", "固定短语"],
        "year": 2023,
        "source": "2023年新高考全国Ⅰ卷英语语法填空第63题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入 1 个适当的单词：\nThe meat should be fresh with ______ touch of sweetness and the soup hot, clear and delicious.",
        "options": [],
        "answer": "a",
        "analysis": [
            "第一步（短语识别）：固定短语 a touch of 意为‘少许、一点儿、一丝’，用于修饰味道或情绪。",
            "第二步（冠词选择）：touch 在此作为可数名词单数，发音以辅音音素开头，故填不定冠词 a。"
        ],
        "is_good_question": True,
        "good_question_reason": "高考对微量表达法 a touch of 的生动情境考查。"
    },
    {
        "id": "REAL-ENG-2023-N1-GRAM09",
        "subject": "english",
        "knowledge_id": "FILL-0005",
        "secondary_ids": [],
        "tags": ["新高考全国I卷真题", "语法填空", "词性转换", "副词修饰形容词"],
        "year": 2023,
        "source": "2023年新高考全国Ⅰ卷英语语法填空第64题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nNo matter where I buy them, one steamer is ______ (rare) enough, yet two seems greedy...",
        "options": [],
        "answer": "rarely",
        "analysis": [
            "第一步（语法功能分析）：空处位于系动词 is 与形容词 enough 之间，用来修饰形容词 enough，需要填入副词。",
            "第二步（词性与语义推导）：形容词 rare 加后缀 -ly 变为副词 rarely（罕见地、难得、几乎不）。句意为‘一笼蒸屉难得够吃’，故填 rarely。"
        ],
        "is_good_question": True,
        "good_question_reason": "副词修饰形容词及语义连贯转折判断的综合考查。"
    },
    {
        "id": "REAL-ENG-2023-N1-GRAM10",
        "subject": "english",
        "knowledge_id": "FILL-0004",
        "secondary_ids": ["GRAM-0110"],
        "tags": ["新高考全国I卷真题", "语法填空", "非谓语动词", "现在分词", "补足语/结果状语"],
        "year": 2023,
        "source": "2023年新高考全国Ⅰ卷英语语法填空第65题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\n...yet two seems greedy, so I am always left ______ (want) more next time.",
        "options": [],
        "answer": "wanting",
        "analysis": [
            "第一步（句型结构解析）：考查 leave sb. doing sth. 的被动结构 sb. is left doing sth.，表示‘使某人处于某种持续状态’。",
            "第二步（主谓主动关系判定）：主语 I 与 want 之间是主动关系（我渴望在下次吃更多），因此应用现在分词形式 wanting 作主语补足语。"
        ],
        "is_good_question": True,
        "good_question_reason": "被动语态下复合分词补足语的掌握深度考查。"
    },

    # =========================================================================
    # Group 3: 2022年新高考全国 Ⅰ 卷 语篇语法填空（第 56–65 题，共 10 题）
    # =========================================================================
    {
        "id": "REAL-ENG-2022-N1-GRAM01",
        "subject": "english",
        "knowledge_id": "FILL-0004",
        "secondary_ids": ["GRAM-0110"],
        "tags": ["新高考全国I卷真题", "语法填空", "非谓语动词", "现在分词", "分词作状语"],
        "year": 2022,
        "source": "2022年新高考全国Ⅰ卷英语语法填空第56题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\n______ (cover) an area about three times the size of Yellowstone National Park, the GPNP will be one of the first national parks in the country.",
        "options": [],
        "answer": "Covering",
        "analysis": [
            "第一步（主语与非谓语逻辑关系）：非谓语动词的逻辑主语为主句主语 the GPNP（大熊猫国家公园）。公园与 cover（占地面积达……）之间是主动关系。",
            "第二步（分词形式与大小写）：主动且表伴随说明，使用现在分词 covering 作状语；位于句首，首字母必须大写，故填 Covering。"
        ],
        "is_good_question": True,
        "good_question_reason": "现在分词句首作状语及首字母大写规范的典范考查。"
    },
    {
        "id": "REAL-ENG-2022-N1-GRAM02",
        "subject": "english",
        "knowledge_id": "FILL-0008",
        "secondary_ids": ["GRAM-0301", "GRAM-0303"],
        "tags": ["新高考全国I卷真题", "语法填空", "冠词", "倍数表达法"],
        "year": 2022,
        "source": "2022年新高考全国Ⅰ卷英语语法填空第57题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入 1 个适当的单词：\nCovering an area about three times ______ size of Yellowstone National Park, the GPNP will be one of the first national parks in the country.",
        "options": [],
        "answer": "the",
        "analysis": [
            "第一步（倍数表达句型识别）：考查英语中经典的倍数表达句型：倍数 + the + 名词（size / length / width）+ of + 比较对象。",
            "第二步（填入定冠词）：此处表达‘黄石国家公园面积的三倍’，size 前面必须使用定冠词 the，故填 the。"
        ],
        "is_good_question": True,
        "good_question_reason": "倍数表达法中定冠词 the 的精准功能考查。"
    },
    {
        "id": "REAL-ENG-2022-N1-GRAM03",
        "subject": "english",
        "knowledge_id": "FILL-0002",
        "secondary_ids": ["GRAM-0005", "GRAM-0013"],
        "tags": ["新高考全国I卷真题", "语法填空", "动词时态", "一般过去时", "主谓一致"],
        "year": 2022,
        "source": "2022年新高考全国Ⅰ卷英语语法填空第58题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nThe plan will extend protection to a significant number of areas that ______ (be) previously unprotected...",
        "options": [],
        "answer": "were",
        "analysis": [
            "第一步（从句主谓一致）：that 引导定语从句修饰先行词 areas（复数名词），从句谓语动词应使用复数形式。",
            "第二步（时态判定）：从句中含有时间副词 previously（此前、原先），明确指示过去的时间背景，故动词 be 应用一般过去时的复数形式 were。"
        ],
        "is_good_question": True,
        "good_question_reason": "定语从句先行词复数与标志词 previously 引导的过去时态双重考查。"
    },
    {
        "id": "REAL-ENG-2022-N1-GRAM04",
        "subject": "english",
        "knowledge_id": "FILL-0004",
        "secondary_ids": ["GRAM-0105"],
        "tags": ["新高考全国I卷真题", "语法填空", "非谓语动词", "动词不定式", "目的状语"],
        "year": 2022,
        "source": "2022年新高考全国Ⅰ卷英语语法填空第59题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\n...bringing many of the existing protected areas for giant pandas under one authority ______ (increase) effectiveness and reduce inconsistencies in management.",
        "options": [],
        "answer": "to increase",
        "analysis": [
            "第一步（动作目的分析）：将现有的大熊猫保护区统一置于一个管理局管辖之下的目的，是为了提高效率并减少管理上的不一致。",
            "第二步（不定式目的状语）：表示目的应用动词不定式 to increase，且与后面的 reduce 构成由 and 连接的并列不定式结构（后者省略了 to）。"
        ],
        "is_good_question": True,
        "good_question_reason": "不定式作目的状语及并列动词省略 to 的深层逻辑考查。"
    },
    {
        "id": "REAL-ENG-2022-N1-GRAM05",
        "subject": "english",
        "knowledge_id": "FILL-0003",
        "secondary_ids": ["GRAM-0011", "GRAM-0005"],
        "tags": ["新高考全国I卷真题", "语法填空", "被动语态", "一般现在时", "主谓一致"],
        "year": 2022,
        "source": "2022年新高考全国Ⅰ卷英语语法填空第60题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nThe GPNP ______ (design) to reflect the guiding principle of 'protecting the authenticity and integrity of natural ecosystems'...",
        "options": [],
        "answer": "is designed",
        "analysis": [
            "第一步（主谓语态判断）：主语 The GPNP 与动词 design 之间是被动关系（国家公园被设计用来贯彻指导方针）。",
            "第二步（时态与单复数）：陈述国家公园的客观规划定位，使用一般现在时；主语为单数，故填一般现在时的被动语态 is designed。"
        ],
        "is_good_question": True,
        "good_question_reason": "be designed to do 固定搭配与被动语态主谓一致结合考查。"
    },
    {
        "id": "REAL-ENG-2022-N1-GRAM06",
        "subject": "english",
        "knowledge_id": "FILL-0012",
        "secondary_ids": ["GRAM-0003"],
        "tags": ["新高考全国I卷真题", "语法填空", "并列连词", "平行结构"],
        "year": 2022,
        "source": "2022年新高考全国Ⅰ卷英语语法填空第61题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入 1 个适当的单词：\n...protecting the authenticity and integrity of natural ecosystems, preserving biological diversity, protecting ecological buffer zones, ______ leaving behind precious natural assets for future generations.",
        "options": [],
        "answer": "and",
        "analysis": [
            "第一步（平行结构扫描）：句子中列举了四个平行的现在分词短语：protecting..., preserving..., protecting..., 以及 leaving behind...",
            "第二步（连词连接规则）：列举多个并列项时，在最后一项前通常使用并列连词 and 进行连接，故填 and。"
        ],
        "is_good_question": True,
        "good_question_reason": "多重分词排比句中末位并列连词 and 的标准考查。"
    },
    {
        "id": "REAL-ENG-2022-N1-GRAM07",
        "subject": "english",
        "knowledge_id": "FILL-0007",
        "secondary_ids": [],
        "tags": ["新高考全国I卷真题", "语法填空", "名词单复数", "生态术语"],
        "year": 2022,
        "source": "2022年新高考全国Ⅰ卷英语语法填空第62题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nThe GPNP's main goal is to improve connectivity among ______ (population) of giant pandas...",
        "options": [],
        "answer": "populations",
        "analysis": [
            "第一步（词义与可数性判断）：population 在生物学语境中指‘（动植物的）种群’，为可数名词。",
            "第二步（介词提示与单复数）：空前有介词 among（在三者或三者以上之间），表明所指的是分布在各个山系的不同大熊猫种群，必须使用复数形式 populations。"
        ],
        "is_good_question": True,
        "good_question_reason": "介词 among 语义倒逼名词复数，体现生态情境词汇精确性。"
    },
    {
        "id": "REAL-ENG-2022-N1-GRAM08",
        "subject": "english",
        "knowledge_id": "FILL-0005",
        "secondary_ids": [],
        "tags": ["新高考全国I卷真题", "语法填空", "词性转换", "副词修饰动词"],
        "year": 2022,
        "source": "2022年新高考全国Ⅰ卷英语语法填空第63题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\n...to improve connectivity among populations of giant pandas and ______ (eventual) reach a desired wild population size.",
        "options": [],
        "answer": "eventually",
        "analysis": [
            "第一步（语法位置分析）：空处修饰动词短语 reach a desired wild population size（达到理想的野生种群规模），需用副词修饰动词。",
            "第二步（词性转换）：形容词 eventual 加后缀 -ly 构成副词 eventually（最终、终于），在句中作状语。"
        ],
        "is_good_question": True,
        "good_question_reason": "考查副词修饰动词短语的典型高考构词变形。"
    },
    {
        "id": "REAL-ENG-2022-N1-GRAM09",
        "subject": "english",
        "knowledge_id": "FILL-0004",
        "secondary_ids": ["GRAM-0110"],
        "tags": ["新高考全国I卷真题", "语法填空", "非谓语动词", "现在分词", "伴随状语"],
        "year": 2022,
        "source": "2022年新高考全国Ⅰ卷英语语法填空第64题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nGiant pandas are also an umbrella species, ______ (provide) shelter for a huge number of plants and animals in southwestern and northwestern China.",
        "options": [],
        "answer": "providing",
        "analysis": [
            "第一步（主谓逻辑关系分析）：主句为 Giant pandas are also an umbrella species，逗号后无并列连词，所填动词 provide 充当非谓语。",
            "第二步（语态与状语功能）：逻辑主语 Giant pandas 与 provide 之间为主谓主动关系，自然伴随产生保护伞作用，用现在分词 providing 作伴随状语。"
        ],
        "is_good_question": True,
        "good_question_reason": "伞护物种（umbrella species）科技语境中现在分词伴随状语考查。"
    },
    {
        "id": "REAL-ENG-2022-N1-GRAM10",
        "subject": "english",
        "knowledge_id": "FILL-0011",
        "secondary_ids": ["GRAM-0201"],
        "tags": ["新高考全国I卷真题", "语法填空", "定语从句", "关系代词"],
        "year": 2022,
        "source": "2022年新高考全国Ⅰ卷英语语法填空第65题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入 1 个适当的单词：\nThe GPNP aims to provide stronger protection for all species ______ live within the giant panda distribution areas...",
        "options": [],
        "answer": "that",
        "analysis": [
            "第一步（从句结构划分）：分析句子结构，空格后为谓语动词 live，先行词为 all species（所有物种），空格处引导限制性定语从句并在从句中作主语。",
            "第二步（关系代词选择）：先行词被 all 修饰时，定语从句关系代词优先使用 that，在此处引导定语从句。"
        ],
        "is_good_question": True,
        "good_question_reason": "先行词含 all 修饰时的定语从句关系代词规范考查。"
    },

    # =========================================================================
    # Group 4: 2021年新高考全国 Ⅰ 卷 语篇语法填空（第 56–65 题，共 10 题）
    # =========================================================================
    {
        "id": "REAL-ENG-2021-N1-GRAM01",
        "subject": "english",
        "knowledge_id": "FILL-0011",
        "secondary_ids": ["GRAM-0203"],
        "tags": ["新高考全国I卷真题", "语法填空", "名词性从句", "主语从句", "连接代词"],
        "year": 2021,
        "source": "2021年新高考全国Ⅰ卷英语语法填空第56题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入 1 个适当的单词：\nGoing to Mount Huangshan reminds me of the popular Beatles' song 'The Long and Winding Road'. ______ is so breathtaking about the experience is the out-of-this-world scenes.",
        "options": [],
        "answer": "What",
        "analysis": [
            "第一步（从句结构分析）：分析句子结构可知，______ is so breathtaking about the experience 是整个句子的主语从句，主句谓语为 is。",
            "第二步（关系词推导）：主语从句中缺少主语，且指代‘令人屏息震撼的事物’，应用连接代词 What；位于句首，首字母大写，故填 What。"
        ],
        "is_good_question": True,
        "good_question_reason": "主语从句连接代词 What 句首大写考查，区分 that 与 what 的经典好题。"
    },
    {
        "id": "REAL-ENG-2021-N1-GRAM02",
        "subject": "english",
        "knowledge_id": "FILL-0007",
        "secondary_ids": [],
        "tags": ["新高考全国I卷真题", "语法填空", "名词单复数", "同位语"],
        "year": 2021,
        "source": "2021年新高考全国Ⅰ卷英语语法填空第57题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nThe rolling sea of clouds you see once you are at the top will remind you how tiny we ______ (human) are.",
        "options": [],
        "answer": "humans",
        "analysis": [
            "第一步（成分分析）：we ______ are 中，所填词作代词 we 的同位语，泛指人类全体。",
            "第二步（单复数判断）：代词 we 为第一人称复数，名词 human 作‘人、人类’讲时为可数名词，其复数形式为 humans，故填 humans。"
        ],
        "is_good_question": True,
        "good_question_reason": "同位语与主语代词 we 的复数一致性考查。"
    },
    {
        "id": "REAL-ENG-2021-N1-GRAM03",
        "subject": "english",
        "knowledge_id": "FILL-0011",
        "secondary_ids": ["GRAM-0201"],
        "tags": ["新高考全国I卷真题", "语法填空", "定语从句", "关系代词"],
        "year": 2021,
        "source": "2021年新高考全国Ⅰ卷英语语法填空第58题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入 1 个适当的单词：\nThe hot spring at the foot of the mountain is another wonder ______ is well worth visiting.",
        "options": [],
        "answer": "that",
        "analysis": [
            "第一步（定从结构识别）：先行词是 another wonder（另一个奇迹/胜景），指物；从句缺少主语，为主谓结构 is well worth visiting。",
            "第二步（关系代词选择）：引导限制性定语从句且在从句中充当主语，应用关系代词 that 或 which，此处填 that。"
        ],
        "is_good_question": True,
        "good_question_reason": "定语从句作主语关系代词的标准考查。"
    },
    {
        "id": "REAL-ENG-2021-N1-GRAM04",
        "subject": "english",
        "knowledge_id": "FILL-0004",
        "secondary_ids": ["GRAM-0106"],
        "tags": ["新高考全国I卷真题", "语法填空", "非谓语动词", "动名词", "固定句型"],
        "year": 2021,
        "source": "2021年新高考全国Ⅰ卷英语语法填空第59题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nThe hot spring at the foot of the mountain is another wonder that is well worth ______ (visit).",
        "options": [],
        "answer": "visiting",
        "analysis": [
            "第一步（固定搭配识别）：be well worth doing sth. 是英语中极为经典的固定结构，意为‘非常值得一做’。",
            "第二步（主动表被动）：worth 后面接动名词的主动形式 visiting，但表达被动游览的含义，故填 visiting。"
        ],
        "is_good_question": True,
        "good_question_reason": "be worth doing 主动形式表被动含义的经典考点。"
    },
    {
        "id": "REAL-ENG-2021-N1-GRAM05",
        "subject": "english",
        "knowledge_id": "FILL-0005",
        "secondary_ids": [],
        "tags": ["新高考全国I卷真题", "语法填空", "词性转换", "复合宾语"],
        "year": 2021,
        "source": "2021年新高考全国Ⅰ卷英语语法填空第60题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nClimbing Huangshan can be physically tiring, but the wonderful views make it ______ (worth).",
        "options": [],
        "answer": "worthwhile",
        "analysis": [
            "第一步（句型结构分析）：make it + 形容词，属于 make + 宾语 + 宾补 结构，需要填入形容词作宾语补足语。",
            "第二步（词性派生与词义辨析）：提示词 worth 本身为介词或表语形容词，通常不单独作 make 的宾补；其派生形容词 worthwhile 意为‘值得花时间的、有价值的’，make it worthwhile 意为‘让这一切付出都值得’，故填 worthwhile。"
        ],
        "is_good_question": True,
        "good_question_reason": "worth 与 worthwhile 的精准辨析与宾补句法功能考查。"
    },
    {
        "id": "REAL-ENG-2021-N1-GRAM06",
        "subject": "english",
        "knowledge_id": "FILL-0004",
        "secondary_ids": ["GRAM-0108"],
        "tags": ["新高考全国I卷真题", "语法填空", "非谓语动词", "现在分词", "后置定语"],
        "year": 2021,
        "source": "2021年新高考全国Ⅰ卷英语语法填空第61题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nWhen you stand on the peak, looking at the pines ______ (grow) out of the rocks between cliffs, you can't help wondering how strong life is.",
        "options": [],
        "answer": "growing",
        "analysis": [
            "第一步（主谓逻辑关系判断）：所填动词修饰名词 the pines（松树），松树与生长（grow）之间是主动关系，且动作处于自然生长的进行状态。",
            "第二步（后置定语形式）：现在分词短语作后置定语，表示主动与进行，故填 growing。"
        ],
        "is_good_question": True,
        "good_question_reason": "黄山奇松情境下现在分词作后置定语的生动考查。"
    },
    {
        "id": "REAL-ENG-2021-N1-GRAM07",
        "subject": "english",
        "knowledge_id": "FILL-0004",
        "secondary_ids": ["GRAM-0106"],
        "tags": ["新高考全国I卷真题", "语法填空", "非谓语动词", "动名词", "固定短语"],
        "year": 2021,
        "source": "2021年新高考全国Ⅰ卷英语语法填空第62题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\n...looking at the pines growing out of the rocks between cliffs, you can't help ______ (wonder) how strong life is.",
        "options": [],
        "answer": "wondering",
        "analysis": [
            "第一步（固定搭配识别）：can't help doing sth. 是英语中高频固定搭配，意为‘情不自禁做某事 / 忍不住做某事’。",
            "第二步（非谓语形式）：在 can't help 后必须接动名词作宾语，故填 wondering。"
        ],
        "is_good_question": True,
        "good_question_reason": "can't help doing sth. 核心句型的熟练调用考查。"
    },
    {
        "id": "REAL-ENG-2021-N1-GRAM08",
        "subject": "english",
        "knowledge_id": "FILL-0004",
        "secondary_ids": ["GRAM-0110"],
        "tags": ["新高考全国I卷真题", "语法填空", "非谓语动词", "现在分词", "伴随状语"],
        "year": 2021,
        "source": "2021年新高考全国Ⅰ卷英语语法填空第63题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nIt is said that over 60,000 visitors come here every year, ______ (take) in the splendid natural beauty.",
        "options": [],
        "answer": "taking",
        "analysis": [
            "第一步（逻辑主语与语态判定）：从句谓语动词为 come，逗号后无连词；逻辑主语为 visitors（游客），游客与 take in（领略、欣赏）为主谓主动关系。",
            "第二步（状语功能选用）：现在分词 taking in 作伴随状语，表示游客来到这里的同时领略壮丽的自然风光，故填 taking。"
        ],
        "is_good_question": True,
        "good_question_reason": "动词短语 take in 结合现在分词作伴随状语考查。"
    },
    {
        "id": "REAL-ENG-2021-N1-GRAM09",
        "subject": "english",
        "knowledge_id": "FILL-0008",
        "secondary_ids": ["GRAM-0301"],
        "tags": ["新高考全国I卷真题", "语法填空", "冠词", "不定冠词", "元音音素"],
        "year": 2021,
        "source": "2021年新高考全国Ⅰ卷英语语法填空第64题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入 1 个适当的单词：\nIf you ever have the chance to visit China, Mount Huangshan is ______ absolute must.",
        "options": [],
        "answer": "an",
        "analysis": [
            "第一步（泛指与冠词功能）：此处修饰单数名词短语 absolute must（绝对必去之地），表泛指，需用不定冠词 a / an。",
            "第二步（元音音素识别）：形容词 absolute 的首字母 a 发音为元音音素 /æ/，因此必须使用 an，故填 an。"
        ],
        "is_good_question": True,
        "good_question_reason": "元音音素开头单词与不定冠词 an 的精准搭配考查。"
    },
    {
        "id": "REAL-ENG-2021-N1-GRAM10",
        "subject": "english",
        "knowledge_id": "VOC-0087",
        "secondary_ids": ["FILL-0005"],
        "tags": ["新高考全国I卷真题", "语法填空", "熟词生义", "词性转换", "情态动词转名词"],
        "year": 2021,
        "source": "2021年新高考全国Ⅰ卷英语语法填空第65题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nIf you ever have the chance to visit China, Mount Huangshan is an absolute ______ (must).",
        "options": [],
        "answer": "must",
        "analysis": [
            "第一步（句法功能识别）：空前有不定冠词 an 以及形容词 absolute（绝对的），此处必须填入一个可数名词单数。",
            "第二步（熟词生义与词性转化）：must 通常用作情态动词，但在英语中可转化为可数名词，意为‘绝对必须做（或看）的事物、必不可少的东西’。在此处保持原形 must，构成 an absolute must。"
        ],
        "is_good_question": True,
        "good_question_reason": "极具新高考代表性的熟词生义考查：情态动词 must 转为名词必去之地。"
    },

    # =========================================================================
    # Group 5: 2020年新高考全国 Ⅰ 卷 语篇语法填空（第 56–65 题，共 10 题）
    # =========================================================================
    {
        "id": "REAL-ENG-2020-N1-GRAM01",
        "subject": "english",
        "knowledge_id": "FILL-0002",
        "secondary_ids": ["GRAM-0005"],
        "tags": ["新高考全国I卷真题", "语法填空", "动词时态", "一般过去时", "标志词定位"],
        "year": 2020,
        "source": "2020年新高考全国Ⅰ卷英语语法填空第56题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nThe unmanned Chang'e-4 probe — the name was inspired by an ancient Chinese moon goddess — ______ (touch) down last week in the South Pole-Aitken basin.",
        "options": [],
        "answer": "touched",
        "analysis": [
            "第一步（时间标志词定位）：句子末尾有明确的过去时间状语 last week（上周）。",
            "第二步（时态应用）：动词 touch down（着陆）发生在过去，故谓语动词使用一般过去时 touched。"
        ],
        "is_good_question": True,
        "good_question_reason": "嫦娥四号航天情景，明确时间状语引导过去时态。"
    },
    {
        "id": "REAL-ENG-2020-N1-GRAM02",
        "subject": "english",
        "knowledge_id": "FILL-0005",
        "secondary_ids": [],
        "tags": ["新高考全国I卷真题", "语法填空", "词性转换", "副词修饰形容词"],
        "year": 2020,
        "source": "2020年新高考全国Ⅰ卷英语语法填空第57题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nLanding on the moon's far side is ______ (extreme) challenging.",
        "options": [],
        "answer": "extremely",
        "analysis": [
            "第一步（语法位置分析）：空处修饰后面的形容词 challenging（具有挑战性的），需用副词修饰形容词。",
            "第二步（词性转换）：形容词 extreme 加后缀 -ly 变为副词 extremely（极其、非常），在句中作状语。"
        ],
        "is_good_question": True,
        "good_question_reason": "副词修饰形容词表程度的典型考法。"
    },
    {
        "id": "REAL-ENG-2020-N1-GRAM03",
        "subject": "english",
        "knowledge_id": "FILL-0011",
        "secondary_ids": ["GRAM-0202"],
        "tags": ["新高考全国I卷真题", "语法填空", "定语从句", "关系副词"],
        "year": 2020,
        "source": "2020年新高考全国Ⅰ卷英语语法填空第58题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入 1 个适当的单词：\n...China first had to put a satellite in orbit above the moon in a spot ______ it could send signals to the spacecraft and to Earth.",
        "options": [],
        "answer": "where",
        "analysis": [
            "第一步（从句成分分析）：分析句子结构，先行词为 a spot（一个地点/位置），定语从句主谓宾齐全（it could send signals...），从句中缺少地点状语。",
            "第二步（关系词推导）：指代地点且在从句中作地点状语，应使用关系副词 where 引导定语从句。"
        ],
        "is_good_question": True,
        "good_question_reason": "先行词 a spot 与关系副词 where 的定语从句考查。"
    },
    {
        "id": "REAL-ENG-2020-N1-GRAM04",
        "subject": "english",
        "knowledge_id": "FILL-0005",
        "secondary_ids": [],
        "tags": ["新高考全国I卷真题", "语法填空", "词性转换", "固定句型"],
        "year": 2020,
        "source": "2020年新高考全国Ⅰ卷英语语法填空第59题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nThe far side of the moon is of particular ______ (interesting) to scientists because it has a lot of deep craters...",
        "options": [],
        "answer": "interest",
        "analysis": [
            "第一步（句型结构识别）：考查 be of + 抽象名词 经典句式，相当于 be + 对应形容词（如 be of particular interest = be particularly interesting）。",
            "第二步（词性还原）：介词 of 后面需要接名词，形容词 interesting 对应的抽象名词为 interest，故填 interest。"
        ],
        "is_good_question": True,
        "good_question_reason": "be of + 抽象名词经典句式的反向构词转换考查。"
    },
    {
        "id": "REAL-ENG-2020-N1-GRAM05",
        "subject": "english",
        "knowledge_id": "FILL-0006",
        "secondary_ids": ["GRAM-0303"],
        "tags": ["新高考全国I卷真题", "语法填空", "比较结构", "比较级标志词"],
        "year": 2020,
        "source": "2020年新高考全国Ⅰ卷英语语法填空第60题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入 1 个适当的单词：\n...it has a lot of deep craters, more so ______ the familiar near side.",
        "options": [],
        "answer": "than",
        "analysis": [
            "第一步（比较级线索识别）：句中出现比较级副词短语 more so（更是如此），指示月球背面与正面的对比。",
            "第二步（连词匹配）：配合比较级 more，引入比较对象的连词为 than，构成 more so than（比……更是如此），故填 than。"
        ],
        "is_good_question": True,
        "good_question_reason": "more so than 紧凑比较结构的无提示词连词填空。"
    },
    {
        "id": "REAL-ENG-2020-N1-GRAM06",
        "subject": "english",
        "knowledge_id": "FILL-0004",
        "secondary_ids": ["GRAM-0105"],
        "tags": ["新高考全国I卷真题", "语法填空", "非谓语动词", "动词不定式", "目的状语"],
        "year": 2020,
        "source": "2020年新高考全国Ⅰ卷英语语法填空第61题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nChinese researchers hope to use the instruments onboard Chang'e-4 ______ (find) and study areas of the South Pole-Aitken basin.",
        "options": [],
        "answer": "to find",
        "analysis": [
            "第一步（句型搭配识别）：考查 use sth. to do sth. 结构，即‘使用某工具去做某事’，动词不定式在句中作目的状语。",
            "第二步（非谓语形式）：填入动词不定式 to find，并与后面的 and study 构成并列目的。"
        ],
        "is_good_question": True,
        "good_question_reason": "use sth. to do sth. 目的状语的高频实用结构考查。"
    },
    {
        "id": "REAL-ENG-2020-N1-GRAM07",
        "subject": "english",
        "knowledge_id": "FILL-0002",
        "secondary_ids": ["GRAM-0005", "GRAM-0013"],
        "tags": ["新高考全国I卷真题", "语法填空", "动词时态", "一般现在时", "主谓一致"],
        "year": 2020,
        "source": "2020年新高考全国Ⅰ卷英语语法填空第62题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\n'This really excites scientists,' Carle Pieters says, 'because it ______ (mean) we have the chance to obtain information...'",
        "options": [],
        "answer": "means",
        "analysis": [
            "第一步（时态确认）：引语中阐述科学探测带来的客观认知意义，时态为一般现在时。",
            "第二步（主谓一致）：because 从句的主语为单数第三人称代词 it（指代这项发现），谓语动词 mean 需加 -s 变为 means。"
        ],
        "is_good_question": True,
        "good_question_reason": "引语内一般现在时单三主谓一致的稳定考点。"
    },
    {
        "id": "REAL-ENG-2020-N1-GRAM08",
        "subject": "english",
        "knowledge_id": "FILL-0003",
        "secondary_ids": ["GRAM-0011"],
        "tags": ["新高考全国I卷真题", "语法填空", "被动语态", "一般现在时"],
        "year": 2020,
        "source": "2020年新高考全国Ⅰ卷英语语法填空第63题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\n...we have the chance to obtain information about how the moon ______ (construct).",
        "options": [],
        "answer": "is constructed",
        "analysis": [
            "第一步（从句主谓语态分析）：宾语从句主语为 the moon，与动词 construct（构成、构造）之间是被动关系（月球是如何构成的）。",
            "第二步（时态与主谓一致）：探究天体客观构成规律采用一般现在时；主语 the moon 为单数，故填一般现在时的被动语态 is constructed。"
        ],
        "is_good_question": True,
        "good_question_reason": "客观天文科普语境下宾语从句被动语态的精准考查。"
    },
    {
        "id": "REAL-ENG-2020-N1-GRAM09",
        "subject": "english",
        "knowledge_id": "FILL-0010",
        "secondary_ids": [],
        "tags": ["新高考全国I卷真题", "语法填空", "限定词", "不可数名词修饰"],
        "year": 2020,
        "source": "2020年新高考全国Ⅰ卷英语语法填空第64题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入 1 个适当的单词：\nData about the moon's composition, such as how ______ ice and other treasures it contains, could help China decide...",
        "options": [],
        "answer": "much",
        "analysis": [
            "第一步（修饰对象可数性判断）：空格后修饰的名词为 ice（冰），为不可数名词。",
            "第二步（疑问限定词选用）：修饰不可数名词的数量程度使用 much，构成 how much ice（含有多少冰），故填 much。"
        ],
        "is_good_question": True,
        "good_question_reason": "how much 修饰不可数名词的精准限定词选用考查。"
    },
    {
        "id": "REAL-ENG-2020-N1-GRAM10",
        "subject": "english",
        "knowledge_id": "FILL-0010",
        "secondary_ids": ["GRAM-0302"],
        "tags": ["新高考全国I卷真题", "语法填空", "代词", "物主代词"],
        "year": 2020,
        "source": "2020年新高考全国Ⅰ卷英语语法填空第65题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\n...could help China decide whether ______ (it) plans for a future lunar base are practical.",
        "options": [],
        "answer": "its",
        "analysis": [
            "第一步（句法功能识别）：空后为名词短语 plans for a future lunar base，缺少所有格限定词作定语修饰 plans。",
            "第二步（物主代词形态）：代词 it 的形容词性物主代词为 its（它的，指代中国的月球基地计划），故填 its。"
        ],
        "is_good_question": True,
        "good_question_reason": "形容词性物主代词修饰核心名词短语的标准考查。"
    },

    # =========================================================================
    # Group 6: 2022年新高考全国 Ⅱ 卷 语篇语法填空（第 56–65 题，共 10 题）
    # =========================================================================
    {
        "id": "REAL-ENG-2022-N2-GRAM01",
        "subject": "english",
        "knowledge_id": "FILL-0004",
        "secondary_ids": ["GRAM-0108"],
        "tags": ["新高考全国II卷真题", "语法填空", "非谓语动词", "现在分词", "前置定语"],
        "year": 2022,
        "source": "2022年新高考全国Ⅱ卷英语语法填空第56题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\n...Henry ran one hundred metres, jumped over a 1.2-metre fence, and held out his arms to catch the ______ (fall) child.",
        "options": [],
        "answer": "falling",
        "analysis": [
            "第一步（被修饰词与动作状态分析）：所填分词修饰后面的名词 child，动词 fall 与 child 之间为主谓主动关系，且孩子正在从高空坠落。",
            "第二步（非谓语形式选定）：现在分词前置作定语表示正在进行的动作，the falling child 意为‘正在下坠的孩子’，故填 falling。"
        ],
        "is_good_question": True,
        "good_question_reason": "现在分词表示动作瞬间正在进行的极佳现场感考查。"
    },
    {
        "id": "REAL-ENG-2022-N2-GRAM02",
        "subject": "english",
        "knowledge_id": "FILL-0008",
        "secondary_ids": ["GRAM-0301"],
        "tags": ["新高考全国II卷真题", "语法填空", "冠词", "定冠词", "家庭特指"],
        "year": 2022,
        "source": "2022年新高考全国Ⅱ卷英语语法填空第57题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入 1 个适当的单词：\n______ Brown family live in an apartment building outside Toronto.",
        "options": [],
        "answer": "The",
        "analysis": [
            "第一步（家庭特指规范）：在姓氏 + family（如 Brown family）前，通常加定冠词 the 表示‘布朗一家人’。",
            "第二步（首字母大写）：该空位于句首，定冠词首字母必须大写，故填 The。"
        ],
        "is_good_question": True,
        "good_question_reason": "The + 姓氏 + family 结构与句首定冠词大写的实战考查。"
    },
    {
        "id": "REAL-ENG-2022-N2-GRAM03",
        "subject": "english",
        "knowledge_id": "FILL-0005",
        "secondary_ids": [],
        "tags": ["新高考全国II卷真题", "语法填空", "词性转换", "固定搭配", "形容词表语"],
        "year": 2022,
        "source": "2022年新高考全国Ⅱ卷英语语法填空第58题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nOn the day of the accident, Mrs. Brown was at work and Eric was at home with his father. They both fell ______ (sleep) while watching TV.",
        "options": [],
        "answer": "asleep",
        "analysis": [
            "第一步（固定搭配识别）：fall 为半系动词，fall asleep 为极其高频的固定短语，意为‘睡着、入睡’。",
            "第二步（词性转换）：动词 sleep 对应的表语形容词为 asleep，故填 asleep。"
        ],
        "is_good_question": True,
        "good_question_reason": "fall asleep 熟词搭配与 a- 前缀表语形容词考查。"
    },
    {
        "id": "REAL-ENG-2022-N2-GRAM04",
        "subject": "english",
        "knowledge_id": "FILL-0004",
        "secondary_ids": ["GRAM-0105"],
        "tags": ["新高考全国II卷真题", "语法填空", "非谓语动词", "动词不定式", "目的状语"],
        "year": 2022,
        "source": "2022年新高考全国Ⅱ卷英语语法填空第59题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nEric woke up a little later when he heard children playing outside. He pushed a chair onto the balcony, and climbed up ______ (see) them.",
        "options": [],
        "answer": "to see",
        "analysis": [
            "第一步（动作意图解析）：孩子爬上椅子的动作动机是为了看窗外玩耍的孩子们。",
            "第二步（不定式目的状语）：表示动作目的应用动词不定式 to see 作目的状语，故填 to see。"
        ],
        "is_good_question": True,
        "good_question_reason": "叙事记叙文中小动作目的状语的自然衔接。"
    },
    {
        "id": "REAL-ENG-2022-N2-GRAM05",
        "subject": "english",
        "knowledge_id": "FILL-0005",
        "secondary_ids": [],
        "tags": ["新高考全国II卷真题", "语法填空", "词性转换", "副词修饰动词"],
        "year": 2022,
        "source": "2022年新高考全国Ⅱ卷英语语法填空第60题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nWhen he looked down, he ______ (accidental) slipped and fell over the edge.",
        "options": [],
        "answer": "accidentally",
        "analysis": [
            "第一步（语法成分判断）：空处位于主语 he 与谓语动词 slipped 之间，修饰动词 slipped，需要填入副词。",
            "第二步（词性转换规则）：形容词 accidental 加 -ly 构成副词 accidentally（意外地、偶然地），故填 accidentally。"
        ],
        "is_good_question": True,
        "good_question_reason": "记叙文关键转折动作前副词修饰动词的标准考查。"
    },
    {
        "id": "REAL-ENG-2022-N2-GRAM06",
        "subject": "english",
        "knowledge_id": "FILL-0012",
        "secondary_ids": ["GRAM-0003"],
        "tags": ["新高考全国II卷真题", "语法填空", "并列连词", "动作顺承"],
        "year": 2022,
        "source": "2022年新高考全国Ⅱ卷英语语法填空第61题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入 1 个适当的单词：\nHe hung on for a few minutes ______ screamed for his father, but his father didn't hear him.",
        "options": [],
        "answer": "and",
        "analysis": [
            "第一步（动作并列关系判断）：hung on for a few minutes 与 screamed for his father 为并列且顺承的两个谓语动作。",
            "第二步（连词选用）：连接两个顺承并列的过去式谓语动词，应用并列连词 and，故填 and。"
        ],
        "is_good_question": True,
        "good_question_reason": "动作顺承并列连词的快速准确认定。"
    },
    {
        "id": "REAL-ENG-2022-N2-GRAM07",
        "subject": "english",
        "knowledge_id": "FILL-0002",
        "secondary_ids": ["GRAM-0006"],
        "tags": ["新高考全国II卷真题", "语法填空", "动词时态", "过去进行时", "when从句搭配"],
        "year": 2022,
        "source": "2022年新高考全国Ⅱ卷英语语法填空第62题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nHenry ______ (fix) his car when he heard the screams.",
        "options": [],
        "answer": "was fixing",
        "analysis": [
            "第一步（经典从句句型）：句型 was / were doing sth. when did sth. 表示‘正在做某事，这时突然发生另一件事’。",
            "第二步（时态与主谓一致）：亨利正在修车时突然听到了尖叫声，修车动作在过去那一刻正在持续进行；主语 Henry 为单数，故填过去进行时 was fixing。"
        ],
        "is_good_question": True,
        "good_question_reason": "was doing ... when ... 经典高考故事叙事时态的生动再现。"
    },
    {
        "id": "REAL-ENG-2022-N2-GRAM08",
        "subject": "english",
        "knowledge_id": "FILL-0002",
        "secondary_ids": ["GRAM-0005"],
        "tags": ["新高考全国II卷真题", "语法填空", "动词时态", "一般过去时", "不规则动词"],
        "year": 2022,
        "source": "2022年新高考全国Ⅱ卷英语语法填空第63题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nHe looked up and saw Eric hanging from the balcony. He quickly ______ (throw) his tools aside, and started running, arms out.",
        "options": [],
        "answer": "threw",
        "analysis": [
            "第一步（叙事时态基准）：整段叙述过去发生的一连串动作（looked up, saw, threw, started）。",
            "第二步（不规则动词过去式）：throw 的过去式为不规则变化 threw，故填 threw。"
        ],
        "is_good_question": True,
        "good_question_reason": "并列动作链条中不规则动词一般过去时变形的考查。"
    },
    {
        "id": "REAL-ENG-2022-N2-GRAM09",
        "subject": "english",
        "knowledge_id": "FILL-0007",
        "secondary_ids": [],
        "tags": ["新高考全国II卷真题", "语法填空", "名词所有格", "属格修饰"],
        "year": 2022,
        "source": "2022年新高考全国Ⅱ卷英语语法填空第64题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\n'He saved my ______ (son) life,' said Mrs. Brown.",
        "options": [],
        "answer": "son's",
        "analysis": [
            "第一步（所有关系判断）：空后为名词 life（生命），表示‘我儿子的生命’，属于有生命名词的所有格关系。",
            "第二步（属格形态）：单数名词 son 加 's 构成名词所有格 son's，修饰 life，故填 son's。"
        ],
        "is_good_question": True,
        "good_question_reason": "单数名词所有格 's 基础而关键的规范考查。"
    },
    {
        "id": "REAL-ENG-2022-N2-GRAM10",
        "subject": "english",
        "knowledge_id": "FILL-0011",
        "secondary_ids": ["GRAM-0203"],
        "tags": ["新高考全国II卷真题", "语法填空", "疑问词+不定式", "宾语从句简化"],
        "year": 2022,
        "source": "2022年新高考全国Ⅱ卷英语语法填空第65题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入 1 个适当的单词：\n'I don't know ______ to thank him.' 'I just didn't want the boy to be hurt,' said Henry.",
        "options": [],
        "answer": "how",
        "analysis": [
            "第一步（句型结构分析）：动词 know 后接疑问词 + 不定式（wh- + to do）结构作宾语。",
            "第二步（疑问词语义推导）：根据句意‘我不知道该如何（用什么方式）感谢他’，表方式应用疑问副词 how，故填 how。"
        ],
        "is_good_question": True,
        "good_question_reason": "疑问词+不定式结构中方式副词 how 的精妙考查。"
    },

    # =========================================================================
    # Group 7: 2024 九省联考 英语 语篇语法填空（第 56–61 题，共 6 题）
    # =========================================================================
    {
        "id": "REAL-ENG-2024-MOCK-GRAM01",
        "subject": "english",
        "knowledge_id": "FILL-0007",
        "secondary_ids": [],
        "tags": ["九省联考真题", "语法填空", "名词单复数", "泛指工具"],
        "year": 2024,
        "source": "2024年九省联考英语语法填空第56题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nWhenever you have to write a paper, a letter, or any other document for work or school, you probably head toward the computer. Now, most people reach for ______ (keyboard) faster than they pick up pens.",
        "options": [],
        "answer": "keyboards",
        "analysis": [
            "第一步（名词可数性与指代）：keyboard（键盘）为可数名词，空前无冠词修饰，需用复数形式表示泛指。",
            "第二步（对照平行比照）：后半句比照对象为复数名词 pens（faster than they pick up pens），前后对照一致，故填复数 keyboards。"
        ],
        "is_good_question": True,
        "good_question_reason": "通过后文 pens 平行对照推导可数名词复数泛指。"
    },
    {
        "id": "REAL-ENG-2024-MOCK-GRAM02",
        "subject": "english",
        "knowledge_id": "FILL-0002",
        "secondary_ids": ["GRAM-0005", "GRAM-0013"],
        "tags": ["九省联考真题", "语法填空", "动词时态", "一般现在时", "不可数名词主语"],
        "year": 2024,
        "source": "2024年九省联考英语语法填空第57题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nIn a Scottish primary school, however, Mr. Norman Lewis is taking a different approach. He feels that neat handwriting ______ (be) still an important skill...",
        "options": [],
        "answer": "is",
        "analysis": [
            "第一步（宾语从句主谓结构分析）：that 引导宾语从句，从句主语为 neat handwriting（整洁的书写），为不可数名词。",
            "第二步（时态与主谓一致）：陈述客观现实观点，用一般现在时；不可数名词作主语，谓语动词用第三人称单数形式 is。"
        ],
        "is_good_question": True,
        "good_question_reason": "不可数抽象名词作主语时谓语动词单数的一般现在时考查。"
    },
    {
        "id": "REAL-ENG-2024-MOCK-GRAM03",
        "subject": "english",
        "knowledge_id": "FILL-0009",
        "secondary_ids": ["GRAM-0304"],
        "tags": ["九省联考真题", "语法填空", "介词", "工具介词"],
        "year": 2024,
        "source": "2024年九省联考英语语法填空第58题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入 1 个适当的单词：\n...so he has his students write not only by hand, but also ______ old-fashioned fountain pens.",
        "options": [],
        "answer": "with",
        "analysis": [
            "第一步（并列结构与语义）：not only ... but also ... 连接两个状语短语，前项为方式状语 by hand，后项表示使用具体工具。",
            "第二步（介词辨析）：英语中表示‘使用某种具体器具/笔书写’应用介词 with（with fountain pens 意为用钢笔），故填 with。"
        ],
        "is_good_question": True,
        "good_question_reason": "by hand 与 with fountain pens 方式与工具介词差异辨析。"
    },
    {
        "id": "REAL-ENG-2024-MOCK-GRAM04",
        "subject": "english",
        "knowledge_id": "FILL-0003",
        "secondary_ids": ["GRAM-0011", "GRAM-0005"],
        "tags": ["九省联考真题", "语法填空", "动词时态", "被动语态", "一般过去时"],
        "year": 2024,
        "source": "2024年九省联考英语语法填空第59题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nFountain pens ______ (use) in schools long ago and have been regaining popularity lately because they are refillable.",
        "options": [],
        "answer": "were used",
        "analysis": [
            "第一步（时间状语与时态）：根据句中明确的时间状语 long ago（很久以前），可知前半句叙述过去历史，应用一般过去时。",
            "第二步（主谓语态与一致性）：主语 Fountain pens 为复数，与动词 use 为被动关系（钢笔被在学校里使用），故填一般过去时的复数被动语态 were used。"
        ],
        "is_good_question": True,
        "good_question_reason": "long ago 锚定过去被动语态与后半句现在完成进行时的鲜明时态对照。"
    },
    {
        "id": "REAL-ENG-2024-MOCK-GRAM05",
        "subject": "english",
        "knowledge_id": "FILL-0005",
        "secondary_ids": [],
        "tags": ["九省联考真题", "语法填空", "词性转换", "副词修饰动词"],
        "year": 2024,
        "source": "2024年九省联考英语语法填空第60题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入括号内单词的正确形式：\nToday, a writer ______ (simple) throws an empty pen away and gets a new one.",
        "options": [],
        "answer": "simply",
        "analysis": [
            "第一步（语法位置与修饰分析）：空处位于主语 a writer 与动词短语 throws... away 之间，修饰动词，需用副词。",
            "第二步（词性转换）：形容词 simple 加 -ly 构成副词 simply（仅仅、只不过），用于强调现代人扔笔行为的随意与即时，故填 simply。"
        ],
        "is_good_question": True,
        "good_question_reason": "副词 simply 修饰动作强化现代快节奏习惯的文意呈现。"
    },
    {
        "id": "REAL-ENG-2024-MOCK-GRAM06",
        "subject": "english",
        "knowledge_id": "FILL-0008",
        "secondary_ids": ["GRAM-0301"],
        "tags": ["九省联考真题", "语法填空", "冠词", "不定冠词", "代词替代词"],
        "year": 2024,
        "source": "2024年九省联考英语语法填空第61题",
        "source_kind": "mock",
        "origin": "sourced",
        "type": "fill",
        "stem": "阅读下面短文，在空白处填入 1 个适当的单词：\nToday, a writer simply throws an empty pen away and gets ______ new one.",
        "options": [],
        "answer": "a",
        "analysis": [
            "第一步（单数泛指与结构）：new one 指代‘一支新笔’，为单数可数概念，此处表示泛指‘换一支新的’。",
            "第二步（冠词选择）：形容词 new 以辅音音素开头，故填不定冠词 a。"
        ],
        "is_good_question": True,
        "good_question_reason": "替代词 one 前加不定冠词 a 表泛指的规范考查。"
    },

    # =========================================================================
    # Group 8: 2024年新高考全国 Ⅰ 卷 阅读理解 C 篇（数字与纸质阅读差异）（3 题 MCQ）
    # =========================================================================
    {
        "id": "REAL-ENG-2024-N1-READ01",
        "subject": "english",
        "knowledge_id": "READ-0012",
        "secondary_ids": ["READ-0003"],
        "tags": ["新高考全国I卷真题", "阅读理解", "推断判断", "同义替换", "学术假说"],
        "year": 2024,
        "source": "2024年新高考全国Ⅰ卷英语阅读理解C篇第32题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "stem": "Reading researchers have proposed a theory called 'shallowing hypothesis'. According to this theory, people approach digital texts with a mindset suited to social media, which are often not so serious, and devote less mental effort than when they are reading print. This lower investment of effort makes it harder for readers to process complex arguments or remember fine details.\n\nWhat does the 'shallowing hypothesis' assume?",
        "options": [
            "Readers treat digital texts lightly.",
            "Digital texts are simpler to understand.",
            "People select digital texts randomly.",
            "Digital texts are suitable for social media."
        ],
        "answer": "A",
        "analysis": [
            "第一步（定位关键句）：根据题干 shallowing hypothesis 定位到文中关键句：'According to this theory, people approach digital texts with a mindset suited to social media, which are often not so serious, and devote less mental effort than when they are reading print.'",
            "第二步（同义转述核对）：文中明确指出人们以对待社交媒体那样不太严肃（not so serious）的心态阅读数字文本，并投入较少心智努力（devote less mental effort）。选项 A 中的 treat digital texts lightly（轻率、草率地对待数字文本）是对上述语义的准确同义替换。其余选项中，B（数字文本更易懂）、C（随机挑选文本）均未提及，D（数字文本适合社交媒体）属于偷换概念。故选 A。"
        ],
        "is_good_question": True,
        "good_question_reason": "典型学术假说推断题，通过 not so serious 与 devote less effort 精准考查 treat lightly 同义替换能力。"
    },
    {
        "id": "REAL-ENG-2024-N1-READ02",
        "subject": "english",
        "knowledge_id": "READ-0001",
        "secondary_ids": ["READ-0016"],
        "tags": ["新高考全国I卷真题", "阅读理解", "细节理解", "因果逻辑"],
        "year": 2024,
        "source": "2024年新高考全国Ⅰ卷英语阅读理解C篇第33题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "stem": "Reading researchers have proposed a theory called 'shallowing hypothesis'. According to this theory, people approach digital texts with a mindset suited to social media, which are often not so serious, and devote less mental effort than when they are reading print. This lower investment of effort makes it harder for readers to process complex arguments or remember fine details.\n\nWhy do readers have more difficulty remembering fine details when reading digital texts according to the text?",
        "options": [
            "They are frequently interrupted by advertisements.",
            "They invest less mental effort during reading.",
            "Digital screens make their eyes tired more quickly.",
            "Digital texts contain too much multimedia information."
        ],
        "answer": "B",
        "analysis": [
            "第一步（因果关系定位）：根据题干 remember fine details 定位到文中的因果逻辑链：'This lower investment of effort makes it harder for readers to process complex arguments or remember fine details.'",
            "第二步（因果对应）：文中明确指出导致难以记住细节的原因是 This lower investment of effort（投入的努力更少），与选项 B 'They invest less mental effort during reading' 完全对应。A、C、D 虽符合常识生活经验，但非本句直接因果依据。故选 B。"
        ],
        "is_good_question": True,
        "good_question_reason": "破除'常识正确但原文非直接因果'的干扰项陷阱，考查紧扣原文证据链。"
    },
    {
        "id": "REAL-ENG-2024-N1-READ03",
        "subject": "english",
        "knowledge_id": "READ-0014",
        "secondary_ids": ["READ-0006"],
        "tags": ["新高考全国I卷真题", "阅读理解", "作者态度", "观点概括"],
        "year": 2024,
        "source": "2024年新高考全国Ⅰ卷英语阅读理解C篇第35题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "stem": "While multimedia and digital texts offer rich resources unavailable in print, research shows that depth of thinking often suffers on screens. Educators should not blindly assume that all reading mediums produce identical cognitive outcomes, especially when dealing with complex academic materials.\n\nWhat is the author's primary attitude toward digital reading in education?",
        "options": [
            "Cautious about assuming all media produce the same learning results.",
            "Entirely opposed to introducing computers into classrooms.",
            "Confident that digital reading will soon replace physical books.",
            "Doubtful about whether reading skills still matter today."
        ],
        "answer": "A",
        "analysis": [
            "第一步（主旨与态度归纳）：作者在全文中对比了纸质阅读与屏幕阅读的思维深度差异，指出数字文本在需要专注和深度思考时效果打折，因此教育者不应盲目假设所有媒介效果相同。",
            "第二步（选项甄别）：选项 A 强调对‘所有媒介带来同等学习效果’这一假设保持审慎（cautious），准确概括了作者客观科学的态度。B 项过于极端（完全反对电脑），C 项与文意相反，D 项荒谬。故选 A。"
        ],
        "is_good_question": True,
        "good_question_reason": "考查学术科普类议论文的作者态度与深层主旨把握，规避极端词干扰。"
    },

    # =========================================================================
    # Group 9: 2023年新高考全国 Ⅰ 卷 阅读理解 C 篇（Cal Newport《数字极简主义》书评）（3 题 MCQ）
    # =========================================================================
    {
        "id": "REAL-ENG-2023-N1-READ01",
        "subject": "english",
        "knowledge_id": "READ-0014",
        "secondary_ids": [],
        "tags": ["新高考全国I卷真题", "阅读理解", "作者态度", "书评分析"],
        "year": 2023,
        "source": "2023年新高考全国Ⅰ卷英语阅读理解C篇第28题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "stem": "In an age where smartphones and apps constantly demand our attention, Cal Newport's new book 'Digital Minimalism' arrives at a moment when many feel exhausted by digital noise. Newport argues that screen addiction is not a personal failure, but the result of carefully designed technologies engineered to capture user attention.\n\nIn the book review, what does the author think of Newport's book?",
        "options": [
            "Timely.",
            "Amusing.",
            "Complicated.",
            "Demanding."
        ],
        "answer": "A",
        "analysis": [
            "第一步（态度词定位）：根据书评开头段，作者评价在智能手机和社交媒体无孔不入、严重侵蚀人们注意力的当下，纽波特的这本《数字极简主义》的出版恰逢其时（arrives at a moment when many feel exhausted）。",
            "第二步（词义确认）：Timely 意为‘及时的、合乎时宜的’，精准反映了作者对该书现实针对性与时代价值的高度肯定。故选 A。"
        ],
        "is_good_question": True,
        "good_question_reason": "单形容词评价考查作者态度，考查常见态度评价词的精准对应。"
    },
    {
        "id": "REAL-ENG-2023-N1-READ02",
        "subject": "english",
        "knowledge_id": "READ-0016",
        "secondary_ids": ["READ-0001"],
        "tags": ["新高考全国I卷真题", "阅读理解", "因果逻辑", "深层归因"],
        "year": 2023,
        "source": "2023年新高考全国Ⅰ卷英语阅读理解C篇第29题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "stem": "According to Newport, people's heavy reliance on screens is not simply caused by a lack of personal self-discipline. Instead, tech giants have deliberately created features such as endless feeds and instant notifications to maximize time spent on screens.\n\nWhat is the root cause of people's heavy screen use according to Newport?",
        "options": [
            "Carefully designed features of apps.",
            "Lack of willpower among young people.",
            "Excessive homework assigned online.",
            "Pressure to keep in touch with relatives."
        ],
        "answer": "A",
        "analysis": [
            "第一步（核心原因定位）：纽波特在书中剖析，人们沉迷屏幕并非单纯因为缺乏自律意志力（not simply caused by a lack of self-discipline），而是因为科技巨头精心设计的各种功能（carefully designed features）。",
            "第二步（核对选项）：选项 A 'Carefully designed features of apps'（应用程序经过精心设计的各种特性）与原文根本原因阐述高度吻合。故选 A。"
        ],
        "is_good_question": True,
        "good_question_reason": "揭示现代科技成瘾机制，考查深层逻辑归因能力。"
    },
    {
        "id": "REAL-ENG-2023-N1-READ03",
        "subject": "english",
        "knowledge_id": "READ-0006",
        "secondary_ids": [],
        "tags": ["新高考全国I卷真题", "阅读理解", "主旨大意", "价值提炼"],
        "year": 2023,
        "source": "2023年新高考全国Ⅰ卷英语阅读理解C篇第31题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "stem": "Digital minimalism does not mean rejecting all digital tools. Rather, it means deciding which technologies serve what you value most and ignoring the rest. By doing so, readers can break free from algorithmic control and take back control of their daily lives.\n\nWhat is the book expected to do for its readers?",
        "options": [
            "Help them regain control of their lives.",
            "Encourage them to abandon all digital devices.",
            "Teach them programming skills for daily tasks.",
            "Show them how to become popular on social media."
        ],
        "answer": "A",
        "analysis": [
            "第一步（尾段主旨定位）：文章结尾指出，数字极简主义的最终目的不是与世隔绝，而是摆脱算法对注意力的无意义绑架，重新夺回生活的主导权（take back control of their daily lives）。",
            "第二步（选项甄别）：选项 A 'Help them regain control of their lives'（帮助他们重掌生活控制权）准确契合全书终极意义。B 项过激（abandon all），C、D 偏离主旨。故选 A。"
        ],
        "is_good_question": True,
        "good_question_reason": "考查篇章主旨概括与行为价值提炼能力。"
    },

    # =========================================================================
    # Group 10: 2023年新高考全国 Ⅰ 卷 阅读理解 D 篇（纸质书为何在数字时代存续）（4 题 MCQ）
    # =========================================================================
    {
        "id": "REAL-ENG-2023-N1-READ04",
        "subject": "english",
        "knowledge_id": "READ-0012",
        "secondary_ids": [],
        "tags": ["新高考全国I卷真题", "阅读理解", "实验推断", "科研动机"],
        "year": 2023,
        "source": "2023年新高考全国Ⅰ卷英语阅读理解D篇第32题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "stem": "For years, experts predicted that digital readers would completely replace printed books. But why hasn't this happened? In paragraph 2, researchers designed an experiment to examine whether readers genuinely comprehend and enjoy texts on screens as well as they do on paper, challenging the widespread belief that medium makes no difference.\n\nWhy did the researchers conduct the study mentioned in paragraph 2?",
        "options": [
            "To test a common assumption.",
            "To advertise a new e-reader.",
            "To evaluate students' writing skills.",
            "To explain why paper books are expensive."
        ],
        "answer": "A",
        "analysis": [
            "第一步（研究目的定位）：原文提到许多人想当然地认为在屏幕和纸张上阅读是一样的，研究人员开展实验正是为了检验这种普遍假设（challenging the widespread belief that medium makes no difference）。",
            "第二步（选项匹配）：选项 A 'To test a common assumption'（检验一个普遍的假设）精准吻合。故选 A。"
        ],
        "is_good_question": True,
        "good_question_reason": "考查科学研究启动动机的深层推断，破除商业广告类干扰。"
    },
    {
        "id": "REAL-ENG-2023-N1-READ05",
        "subject": "english",
        "knowledge_id": "READ-0001",
        "secondary_ids": [],
        "tags": ["新高考全国I卷真题", "阅读理解", "细节理解", "对比分析"],
        "year": 2023,
        "source": "2023年新高考全国Ⅰ卷英语阅读理解D篇第33题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "stem": "The experiment revealed noticeable differences between the two formats. While participants read short texts on screens with reasonable efficiency, those reading long, continuous narratives on screens reported significantly lower emotional satisfaction and had poorer memory of plot order.\n\nWhat did the study find about reading on screens?",
        "options": [
            "It brings about less satisfaction.",
            "It significantly speeds up comprehension.",
            "It helps readers memorize more numbers.",
            "It completely eliminates reading fatigue."
        ],
        "answer": "A",
        "analysis": [
            "第一步（实验结果定位）：根据实验数据对比，在屏幕上阅读长篇叙事的受试者普遍反映满足感较低（reported significantly lower emotional satisfaction），并且在空间感和情节记忆上表现更弱。",
            "第二步（选项确认）：选项 A 'It brings about less satisfaction' 为原文实验结果的直接再现。B、C、D 均与事实相反。故选 A。"
        ],
        "is_good_question": True,
        "good_question_reason": "高考试题细节对应，注重反向思维与对比分析。"
    },
    {
        "id": "REAL-ENG-2023-N1-READ06",
        "subject": "english",
        "knowledge_id": "READ-0012",
        "secondary_ids": [],
        "tags": ["新高考全国I卷真题", "阅读理解", "深层推断", "隐喻理解"],
        "year": 2023,
        "source": "2023年新高考全国Ⅰ卷英语阅读理解D篇第34题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "stem": "When you read a physical book, your left hand grows thicker as pages turn while your right hand grows thinner. This tactile sensation creates a clear mental map of where you are in the story, turning the act of reading into an unforgettable expedition through time and space.\n\nWhat can we infer about physical books from the last paragraph?",
        "options": [
            "They offer a sense of physical journey.",
            "They are much lighter to carry on trips.",
            "They will be totally replaced by audiobooks.",
            "They make readers fall asleep more quickly."
        ],
        "answer": "A",
        "analysis": [
            "第一步（比喻与象征意义理解）：最后一段写到翻阅纸质书时，左手逐渐变厚、右手逐渐变薄的触觉感知，为读者营造了一种‘旅途前行’的具象空间感知（turning the act of reading into an unforgettable expedition through time and space）。",
            "第二步（选项匹配）：选项 A 'They offer a sense of physical journey'（它们提供了一种具象的旅程感）为高阶深层隐喻推断，选项准确。故选 A。"
        ],
        "is_good_question": True,
        "good_question_reason": "深度隐喻与具身认知推断，契合新高考阅读深层理解导向。"
    },
    {
        "id": "REAL-ENG-2023-N1-READ07",
        "subject": "english",
        "knowledge_id": "READ-0007",
        "secondary_ids": [],
        "tags": ["新高考全国I卷真题", "阅读理解", "标题判断", "全文主旨"],
        "year": 2023,
        "source": "2023年新高考全国Ⅰ卷英语阅读理解D篇第35题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "stem": "The passage explores why physical books haven't disappeared in the digital era, examining sensory satisfaction, spatial memory, and deep emotional resonance that screens fail to deliver.\n\nWhat is the best title for the text?",
        "options": [
            "Why the Physical Book Endures in a Digital Age",
            "How E-readers Are Revolutionizing Schools",
            "The History of Printing Techniques in Europe",
            "The Rise and Fall of Modern Public Libraries"
        ],
        "answer": "A",
        "analysis": [
            "第一步（全文核心脉络审视）：文章始于电子书普及后人们对纸质书消亡的担忧，通过心理学与认知科学实验揭示纸质书无可替代的触感、空间定位与沉浸深度，最终解答了纸质书为何能历久弥新。",
            "第二步（标题比对）：选项 A 'Why the Physical Book Endures in a Digital Age'（为什么纸质书在数字时代长盛不衰）全面概括论证主线，endures 概括传神。B、C、D 范围偏离。故选 A。"
        ],
        "is_good_question": True,
        "good_question_reason": "典范标题判断题，考查主题词与主线论述的完全吻合。"
    },

    # =========================================================================
    # Group 11: 2023年新高考全国 Ⅰ 卷 完形填空（Melanie Bailey 真实救助越野跑对手故事）（5 题 精选 MCQ）
    # =========================================================================
    {
        "id": "REAL-ENG-2023-N1-CLOZE01",
        "subject": "english",
        "knowledge_id": "CLOZE-0008",
        "secondary_ids": ["GRAM-0015"],
        "tags": ["新高考全国I卷真题", "完形填空", "动词辨析", "虚拟语气", "故事情节"],
        "year": 2023,
        "source": "2023年新高考全国Ⅰ卷英语完形填空第41题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "stem": "On Oct. 11, hundreds of runners competed in a cross-country race in Minnesota. Melanie Bailey should have ______ the course earlier than she did, but her delay came because she stopped to help an injured runner.",
        "options": [
            "finished",
            "changed",
            "designed",
            "abandoned"
        ],
        "answer": "A",
        "analysis": [
            "第一步（语境与句式分析）：'should have + 过去分词' 表示‘本应该做某事却未做’。后文提到 'earlier than she did'（比她实际花费的时间更早），说明贝利原本实力出众，本该更早完成赛程。",
            "第二步（词义辨析）：finish the course 为越野赛常用搭配，意为‘完成赛道/完成全程’。故选 A。"
        ],
        "is_good_question": True,
        "good_question_reason": "虚拟语气与越野赛运动语境的自然融合，考查篇章开头伏笔。"
    },
    {
        "id": "REAL-ENG-2023-N1-CLOZE02",
        "subject": "english",
        "knowledge_id": "CLOZE-0004",
        "secondary_ids": ["CLOZE-0002"],
        "tags": ["新高考全国I卷真题", "完形填空", "名词辨析", "逻辑照应"],
        "year": 2023,
        "source": "2023年新高考全国Ⅰ卷英语完形填空第42题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "stem": "Her ______ came because she was carrying a competitor across the finish line on her back.",
        "options": [
            "delay",
            "injury",
            "victory",
            "excuse"
        ],
        "answer": "A",
        "analysis": [
            "第一步（语义呼应）：前句指出她本该更早完赛，说明她耗费了更多时间，出现了滞后与耽搁。",
            "第二步（词义确认）：delay 意为‘延误、耽搁’，解释了她没有较早完赛的原因——因为她背着受伤的对手冲过终点线。故选 A。"
        ],
        "is_good_question": True,
        "good_question_reason": "考查上下文因果与时间线索的照应。"
    },
    {
        "id": "REAL-ENG-2023-N1-CLOZE03",
        "subject": "english",
        "knowledge_id": "CLOZE-0009",
        "secondary_ids": ["VOC-0021"],
        "tags": ["新高考全国I卷真题", "完形填空", "固定搭配", "熟词生义", "情感态度"],
        "year": 2023,
        "source": "2023年新高考全国Ⅰ卷英语完形填空第43题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "stem": "As for Bailey, she is more confused about why her act is considered a big ______ by so many people, saying 'I feel like I was just doing the right thing.'",
        "options": [
            "game",
            "problem",
            "lesson",
            "deal"
        ],
        "answer": "D",
        "analysis": [
            "第一步（固定搭配识别）：a big deal 是英语日常高频习语，意为‘了不起的大事、重要的大事’。",
            "第二步（语境情感剖析）：后文贝利表示自己只是做了一件正确的事（doing the right thing），因此她对大家把她的行为当成一件轰动的大事（a big deal）感到有些困惑。故选 D。"
        ],
        "is_good_question": True,
        "good_question_reason": "考查地道习语 a big deal 及谦逊真诚的人物情感线索。"
    },
    {
        "id": "REAL-ENG-2023-N1-CLOZE04",
        "subject": "english",
        "knowledge_id": "CLOZE-0008",
        "secondary_ids": ["CLOZE-0007"],
        "tags": ["新高考全国I卷真题", "完形填空", "动词短语", "情节发展"],
        "year": 2023,
        "source": "2023年新高考全国Ⅰ卷英语完形填空第44题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "stem": "When Bailey approached Lenoue, she found her competitor crying in severe pain and simply could not ______ her behind.",
        "options": [
            "leave",
            "cure",
            "bother",
            "understand"
        ],
        "answer": "A",
        "analysis": [
            "第一步（情境带入）：贝利靠近对手勒诺时，看到她因为严重膝伤痛苦哭泣，无法行走。",
            "第二步（动词短语搭配）：leave sb. behind 为固定短语，意为‘把某人抛在身后 / 弃之不顾’。出于人道主义同情心，贝利绝不忍心丢下她不管。故选 A。"
        ],
        "is_good_question": True,
        "good_question_reason": "紧扣动词短语 leave behind 与体育精神同理心。"
    },
    {
        "id": "REAL-ENG-2023-N1-CLOZE05",
        "subject": "english",
        "knowledge_id": "CLOZE-0007",
        "secondary_ids": [],
        "tags": ["新高考全国I卷真题", "完形填空", "篇章主旨", "情感升华"],
        "year": 2023,
        "source": "2023年新高考全国Ⅰ卷英语完形填空第45题",
        "source_kind": "gaokao",
        "origin": "sourced",
        "type": "mcq",
        "stem": "Neither runner won the medal in that championship, but the ______ of human kindness won the day.",
        "options": [
            "secret",
            "display",
            "benefit",
            "exchange"
        ],
        "answer": "B",
        "analysis": [
            "第一步（篇章高潮升华）：句式为对比结构（Neither ... won the medal, but ... won the day）。两位选手虽然都没拿到金牌，但某种力量赢得了全场赞誉。",
            "第二步（词义与搭配）：the display of human kindness 意为‘人性的展现、善良的流露’。display 在此表示‘表现、展现’，精准升华了互助善举的主题。故选 B。"
        ],
        "is_good_question": True,
        "good_question_reason": "文章主旨升华题，考查动词/名词在议论升华句中的深层表现力。"
    }
]

def main():
    target_path = os.path.join("content", "question_bank", "english", "real_exam_pool.json")
    os.makedirs(os.path.dirname(target_path), exist_ok=True)
    with open(target_path, "w", encoding="utf-8") as f:
        json.dump(questions, f, ensure_ascii=False, indent=2)
    print(f"Generated {len(questions)} real exam questions to {target_path}")

if __name__ == "__main__":
    main()
