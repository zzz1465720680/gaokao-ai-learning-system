#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
mock_ai_server.py — 仅供本地测试的「Chat Completions 兼容」模拟服务。

用途：在没有真实 API Key 的情况下，验证「网页 → ai_server → 上游接口 → 解析 → 校验 → 保存」
整条链路。它就是被 ai_server.py 当成一个普通上游来调用的，所以 ai_server 的代码路径
与真实调用完全一致（只是把接口地址指到这里）。

刻意的故障注入（用于验证错误处理），通过模型名控制：
  mock-ok            正常返回合规课程 JSON
  mock-bad-json      返回非 JSON
  mock-missing-task  漏掉一个任务
  mock-truncate      finish_reason=length（截断）
  mock-500           返回 HTTP 500
  mock-slow          延迟 40 秒（触发前端超时）
  mock-vague         返回含「请自行查找资料」等空泛指令
密钥：Authorization 必须为 Bearer mock-key，否则 401（用于验证鉴权失败分支）。

启动：python server/mock_ai_server.py --port 8910
"""

import argparse
import json
import re
import time
import urllib.parse
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler

EXPECTED_KEY = 'mock-key'


def _passage(topic, words=520):
    base = ('Urban farming has grown rapidly over the past decade. On rooftops, in schoolyards and even '
            'on unused car parks, people are turning concrete surfaces into small farms. Supporters argue '
            'that growing food where people live cuts transport emissions and gives city residents fresh '
            'vegetables. Critics point out that rooftop soil is thin, that buildings can rarely support '
            'heavy loads, and that city air may contain pollutants. Recent research compared 73 urban '
            'farms across three continents. The study found that yields per square metre were often higher '
            'than on conventional farms, mainly because growers used intensive methods and watered carefully. '
            'However, the same study warned that the cooling effect of city greenery had been exaggerated: '
            'trees and crops lowered local temperatures by about 1.5 degrees Celsius on average, while '
            'climate models predict a rise of two degrees or more in the same period. The authors therefore '
            'concluded that urban farming should be treated as one useful tool among many, not as a single '
            'solution. Cities, they argue, must combine targeted planting in the hottest neighbourhoods with '
            'reflective building materials, green roofs and well-designed airflow plans. All local cooling '
            'strategies, they add, still depend on deep reductions in greenhouse gas emissions.')
    while len(base) < words:
        base += ' ' + base
    return base[:words].rsplit(' ', 1)[0] + ' ' + topic + '.'


def _steps_for(task):
    """按任务类型生成合规步骤（含讲解、材料、练习；core 时长不超过预算）"""
    ttype = task.get('task_type', 'grammar')
    budget = int(task.get('estimated_minutes') or 30)
    kids = task.get('allowed_knowledge_ids') or task.get('knowledge_ids') or ['GRAM-0001']
    k0 = kids[0]
    title = task.get('title', '')

    def core(pairs):
        """按预算缩放 core 步骤时长，保证合计不超过预算"""
        total = sum(m for _, m in pairs)
        out, acc = [], 0
        for i, (s, m) in enumerate(pairs):
            v = max(1, round(m * budget / total)) if total else m
            if i == len(pairs) - 1:
                v = max(1, budget - acc)
            acc += v
            out.append((s, v))
        return out

    def S(step_type, title_, instruction, minutes, content=None, questions=None, tier='core',
          completion='read'):
        return {'step_type': step_type, 'title': title_, 'instruction': instruction,
                'estimated_minutes': minutes, 'tier': tier, 'completion_condition': completion,
                'knowledge_ids': kids, 'content': content or [], 'questions': questions or []}

    def mcq(prompt, options, answer, explain, code='RULE_CONFUSION'):
        return {'type': 'mcq', 'prompt': prompt, 'options': options, 'answer': answer,
                'explain': explain, 'knowledge_id': k0, 'error_code': code,
                'source': 'AI 原创模拟'}

    def fill(prompt, answer, accepted, explain):
        return {'type': 'fill', 'prompt': prompt, 'answer': answer, 'accepted': accepted,
                'explain': explain, 'knowledge_id': k0, 'error_code': 'KNOWLEDGE_GAP',
                'source': 'AI 原创模拟'}

    if ttype == 'grammar':
        core_pairs = [
            (S('goal', '今天学什么', '先看清目标与前置知识。', 2, [
                {'type': 'text', 'title': '今日目标', 'body': '掌握 %s 的基本用法。' % title},
                {'type': 'list', 'title': '前置知识', 'items': ['能划分句子成分', '能找出谓语动词']}]), 2),
            (S('explanation', '概念讲解', '读完用自己的话说一遍。', 6, [
                {'type': 'text', 'title': '核心概念',
                 'body': '%s 是句子中承担特定功能的成分，判断时先找谓语再找主语，最后看修饰成分。' % title},
                {'type': 'text', 'title': '为什么重要', 'body': '这是高考语法填空与阅读长难句的公共基础。'}]),
             6),
            (S('rule', '核心规则', '每条规则配一个自己的例句。', 5, [
                {'type': 'list', 'title': '规则', 'items': [
                    '一个简单句只有一个谓语动词。',
                    '先定主干（主 + 谓），再挂修饰成分。',
                    '从句与分词短语都属附加层级，不能当谓语。']},
                {'type': 'formula', 'text': '主语 + 谓语 (+ 宾语/表语) → 主干'}]),
             5),
            (S('example', '例句逐句分析', '先自己分析再看解析。', 6, [
                {'type': 'example', 'en': 'The new library, which was built last year, attracts many students.',
                 'zh': '去年建成的那座新图书馆吸引了很多学生。',
                 'analysis': '去掉 which 从句后主干为 The new library attracts many students，属主谓宾。'},
                {'type': 'example', 'en': 'The reason why he was late remains a mystery.',
                 'zh': '他迟到的原因仍是个谜。',
                 'analysis': '去掉 why 从句后主干为 The reason remains a mystery，属主系表。'}]),
             6),
            (S('errors', '常见错误', '对照自己有没有犯过。', 4, [
                {'type': 'list', 'title': '典型错误', 'items': [
                    '把后置定语误当谓语，造成一句两谓语。',
                    '系动词后的表语误用副词。']}]),
             4),
            (S('quiz', '小测', '闭卷完成，正确率用于更新掌握分。', 6, None, [
                mcq('下列两句中哪一句结构正确？',
                    ['The news made us happy.', 'The news made us happily.'],
                    'The news made us happy.',
                    '宾补与宾语构成逻辑主表关系，用形容词 happy；happily 是副词，不能作宾补。'),
                mcq('下列哪一句是「主系表」结构？',
                    ['The reason remains a mystery.', 'He gave me a book.'],
                    'The reason remains a mystery.', 'remains 是系动词，mystery 为表语；另一句是主谓双宾。'),
                fill('改正：He gave a book me.', 'He gave me a book.', ['He gave me a book.'],
                     '双宾语顺序为人 + 物，应为 gave me a book。')],
                completion='all_questions_answered'), 6),
        ]
        steps = []
        for s, m in core_pairs:
            s['estimated_minutes'] = m
            steps.append(s)
        return steps

    if ttype == 'vocabulary':
        words = task.get('words') or task.get('vocabulary') or ['significant', 'reserved', 'abandon', 'appreciate']
        detail = []
        for w in words[:6]:
            detail.append({'type': 'text', 'title': '%s  /ˈsɪɡnɪfɪkənt/  adj.' % w,
                           'body': '核心释义：重要的；显著的\n常见搭配：%s difference / %s increase\n'
                                   '例句：There has been a %s increase in the number of students.\n'
                                   '易错：与 importance（名词）混用。' % (w, w, w)})
        qs = []
        for w in words[:4]:
            qs.append(mcq('「%s」在高考中的常见意思是？' % w,
                          ['重要的；显著的', '沉默寡言的', '放弃', '感激'],
                          '重要的；显著的',
                          '%s 常作形容词，表示「重要的、显著的」，常修饰 difference / increase。' % w))
        fills = [fill('选择并填入正确形式：There has been a ____ increase in students.',
                      'significant', ['significant'],
                      'increase 前需形容词修饰，significant（显著的）符合语境。'),
                 fill('填空：He ____ (abandon) the plan because of the storm.', 'abandoned',
                      ['abandoned'], '时间状语与叙事语境为过去，abandon 用过去式 abandoned。')]
        steps = [
            S('goal', '今日词汇与范围', '先看清今天精讲哪些词。', 2, [
                {'type': 'text', 'title': '本次精讲词表', 'body': '、'.join(words[:6])},
                {'type': 'list', 'title': '学习要求', 'items': ['认得出', '说得出搭配', '能在语境中选对']}]),
            S('explanation', '词表精讲（逐词）', '按读音→释义→搭配→例句→易错顺序过一遍。', 10, detail),
            S('recognition', 'Recognize（认词）', '看到词选释义。', 4, None, qs[:4],
              completion='all_questions_answered'),
            S('recall', 'Recall（语境辨词）', '在句子里选出正确的词。', 5, None, fills,
              completion='all_questions_answered'),
            S('summary', '小结与自测登记', '填写本次实际记住的词数。', 2, [
                {'type': 'rubric', 'title': '自测标准', 'items': ['能说出释义', '能说出搭配', '能在句中选对']}],
              completion='self_check'),
        ]
        return steps

    if ttype == 'reading':
        passage = _passage('City farming')
        return [
            S('skill', '今日阅读技能', '明确今天练的阅读能力。', 6, [
                {'type': 'text', 'title': '技能：推理判断',
                 'body': '推理题的答案必须能在原文找到证据，只是没直说；排除「常识正确但原文无关」的选项。'},
                {'type': 'formula', 'text': '找证据句 → 推必然结论（数据→趋势 / 行为→态度 / 对比→差异）'}]),
            S('passage', '阅读文章（AI 原创模拟）', '先限时读一遍，再做题。', 12, [
                {'type': 'passage', 'title': 'Urban Farming: A Useful Tool, Not a Solution',
                 'source': 'AI 原创模拟（非真题，仅用于训练）', 'body': passage}]),
            S('practice', '题目', '每题在原文找到证据句再作答。', 10, None, [
                mcq('What does the new research suggest about the cooling effect of urban greenery?',
                    ['It had been exaggerated.', 'It is the only practical solution.',
                     'It is greater than predicted.', 'It has never been measured.'],
                    'It had been exaggerated.',
                    '证据句：the same study warned that the cooling effect of city greenery had been exaggerated。'
                    '选项 B、C 与原文相反；D 与「compared 73 urban farms」矛盾。', 'READING_LOGIC'),
                mcq('Which statement about urban farms is supported by the passage?',
                    ['Yields per square metre can be higher than on conventional farms.',
                     'Rooftop soil is thicker than farmland soil.',
                     'City air is completely free of pollutants.',
                     'Urban farming alone can stop climate change.'],
                    'Yields per square metre can be higher than on conventional farms.',
                    '证据句：yields per square metre were often higher than on conventional farms。'
                    '其余选项均为程度扩大或无中生有。', 'READING_LOGIC'),
                fill('用原文一个词组填空：The authors concluded that urban farming should be treated as one '
                     'useful tool ____ many.', 'among', ['among'],
                     '原文：one useful tool among many。')],
              completion='all_questions_answered'),
            S('error_analysis', '错因归因', '把错误归到具体类型。', 5, [
                {'type': 'list', 'title': '错误类型', 'items': [
                    'READING_LOGIC 逻辑理解偏差', 'VOCABULARY_UNKNOWN 词汇不认识',
                    'CARELESSNESS 粗心', 'TIME_PRESSURE 时间压力']},
                {'type': 'gap', 'text': '今天最大的问题是什么？下一篇要在哪一步改？', 'mode': 'REFLECTION'}],
              completion='self_check'),
            S('summary', '小结', '核对掌握标准。', 2, [
                {'type': 'text', 'title': '掌握标准', 'body': '推理题每题都能写出原文证据句。'}]),
        ]

    if ttype in ('cloze', 'filling'):
        passage = ('Last winter, our school ____ (decide) to start a reading programme. Students who ____ '
                   '(join) the club read at least one book a month. The head teacher said the programme '
                   '____ (design) to help students think independently. Since it began, the number of '
                   'students reading after class ____ (rise) sharply.')
        return [
            S('explanation', '考点讲解', '先读懂判断流程再动笔。', 6, [
                {'type': 'text', 'title': '考点', 'body': '有提示词先判「谓语还是非谓语」，再定时态与语态。'},
                {'type': 'formula', 'text': '找时间状语 → 判主被动 → 定时态 → 回读验证'}]),
            S('passage', '篇章与空位（AI 原创模拟）', '先通读全文抓主题，再逐空判断。', 10, [
                {'type': 'passage', 'title': 'School Reading Programme',
                 'source': 'AI 原创模拟（非真题）', 'body': passage}]),
            S('practice', '逐空判断练习', '按流程做题，做完看解析。', 10, None, [
                fill('第 1 空：our school ____ (decide) to start…', 'decided', ['decided'],
                     'last winter 为过去时间点，主语 school 主动 → decided。'),
                fill('第 2 空：Students who ____ (join) the club…', 'joined', ['joined'],
                     '从句谓语时态与主句一致，过去发生 → joined。'),
                fill('第 3 空：the programme ____ (design) to help…', 'was designed', ['was designed'],
                     'programme 与 design 是被动关系，过去时 → was designed。'),
                fill('第 4 空：the number of students reading after class ____ (rise) sharply.',
                     'has risen', ['has risen'],
                     'Since it began 是现在完成时标志；rise 不及物，无被动 → has risen。')],
              completion='all_questions_answered'),
            S('errors', '常见陷阱', '记住命题人怎么设坑。', 4, [
                {'type': 'list', 'title': '易错点', 'items': ['被动漏写 be', 'since 后误用一般过去时',
                                                              '主谓一致被插入语干扰']}]),
            S('summary', '小结', '核对掌握标准。', 2, [
                {'type': 'text', 'title': '掌握标准', 'body': '10 题中至少 8 题正确，且能说明每空判断依据。'}]),
        ]

    if ttype == 'writing':
        return [
            S('goal', '今日写作能力点', '明确今天练的具体能力。', 4, [
                {'type': 'text', 'title': '能力点：非谓语动词提升句子质量',
                 'body': '用分词作状语合并短句，使表达更紧凑、句式更多样。'},
                {'type': 'list', 'title': '规则', 'items': ['主动且同时 → doing', '被动或完成 → done',
                                                            '逻辑主语须与主句主语一致']}]),
            S('tiers', '三级进阶对照', '看清同一意思的三档写法。', 6, [
                {'type': 'table', 'title': '同一意思的三档表达', 'cols': ['档位', '写法'], 'rows': [
                    ['基础', 'Because he was tired, he went to bed early.'],
                    ['合格', 'Feeling tired, he went to bed early.'],
                    ['优秀', 'Exhausted after the long journey, he sank onto the bed, his legs trembling.']]}]),
            S('rewrite', '改写训练', '把基础句改写成更高级的表达，再对照参考。', 8, [
                {'type': 'list', 'title': '待改写', 'items': [
                    'Because she was moved by his words, she decided to help him.',
                    'He was faced with many difficulties. He refused to give up.']},
                {'type': 'gap', 'text': '把改写后的句子写在这里', 'mode': 'REWRITE'},
                {'type': 'rubric', 'title': '参考表达', 'items': [
                    'Moved by his words, she decided to help him.',
                    'Faced with many difficulties, he refused to give up.']},
                {'type': 'gap', 'text': '自评：本次改写用了几处非谓语？是否出现悬垂？', 'mode': 'REFLECTION'}],
              completion='self_check'),
            S('mini_task', 'Mini Writing Task', '用今天的能力点写一小段（3–5 句）。', 8, [
                {'type': 'text', 'title': '题目', 'body': '描述一次你克服困难的经历，至少使用 2 处非谓语作状语。'},
                {'type': 'gap', 'text': '你的写作（3–5 句）', 'mode': 'WRITE'},
                {'type': 'rubric', 'title': '评价维度', 'items': [
                    '内容要点完整（起因/经过/结果）', '至少 2 处非谓语作状语且无悬垂',
                    '时态统一为过去时', '无中式英语']}],
              questions=[{'type': 'open', 'prompt': '描述一次你克服困难的经历（3–5 句），至少使用 2 处非谓语作状语。',
                          'answer': 'Faced with the coming exam, I felt nervous at first. Determined to make progress, '
                                    'I made a plan and stuck to it. Encouraged by my teacher, I finally improved a lot.',
                          'rubric': ['内容要点完整（起因/经过/结果）', '至少 2 处非谓语作状语且无悬垂', '时态统一为过去时'],
                          'explain': '开放题按评价维度自评，不做字面匹配判错；未达标可重练。',
                          'knowledge_id': k0, 'source': 'AI 原创模拟'}],
              completion='self_check'),
            S('summary', '小结', '把今天的能力点写进素材本。', 2, [
                {'type': 'text', 'title': '自评标准',
                 'body': '三处升级是否出现：①非谓语或从句 ②高级衔接 ③用词更精确。'}]),
        ]

    if ttype == 'listening':
        return [
            S('skill', '今日听力技能', '明确今天练的听力技能。', 5, [
                {'type': 'text', 'title': '技能：转折后定位答案',
                 'body': '正确答案常藏在 but / however / actually / to be honest 之后。'},
                {'type': 'formula', 'text': '听到转折词 → 重点听其后内容'}]),
            S('material', '听力材料（文字稿模式）', '没有音频文件，先朗读文字稿再答题。', 10, [
                {'type': 'gap', 'mode': 'TRANSCRIPT_MODE',
                 'text': '本次为文字稿训练（无音频），不冒充真实听力。需要真实听力请使用自己的音频材料。'},
                {'type': 'text', 'title': 'Transcript（AI 原创模拟）',
                 'body': 'M: Your presentation was well prepared.\n'
                         'W: Thanks, but to be honest, I was so nervous that I forgot half of my points.\n'
                         'M: Why not start with shorter sentences next time?'}]),
            S('quiz', '题目（基于文字稿）', '根据文字稿答题。', 6, None, [
                mcq('How does the woman feel about her presentation?',
                    ['Unsatisfied.', 'Proud.', 'Indifferent.'], 'Unsatisfied.',
                    '转折词 but 之后才是真实评价：so nervous that I forgot half of my points。', 'READING_LOGIC'),
                mcq('What does the man suggest?',
                    ['Starting with shorter sentences.', 'Stopping the task.', 'Listening more.'],
                    'Starting with shorter sentences.', 'Why not start with shorter sentences 是建议句型。',
                    'RULE_CONFUSION')],
              completion='all_questions_answered'),
            S('analysis', '干扰项分析', '标出自己漏听的是哪类信息。', 5, [
                {'type': 'list', 'title': '干扰项怎么设', 'items': [
                    '把转折前的恭维当答案', '把局部细节当主旨', '价格/时间题的干扰项常是原值']}]),
            S('summary', '小结', '核对掌握标准。', 2, [
                {'type': 'text', 'title': '掌握标准', 'body': '转折类题目正确率 ≥85%，能指出决定答案的转折词。'}]),
        ]

    # review / test / setup：按任务性质给表单与检测，不套语法模板
    if ttype == 'test':
        return [
            S('test_brief', '测试说明与通过标准', '先看清通过标准。', 3, [
                {'type': 'text', 'title': '检测内容', 'body': task.get('assessment') or '阶段检测'},
                {'type': 'text', 'title': '通过标准', 'body': task.get('criteria') or '客观题正确率 ≥85%'}]),
            S('test_run', '执行测试', '按限时完成，然后到 Tests 页录入成绩。', 40, [
                {'type': 'gap', 'mode': 'USER_PAPER',
                 'text': '测试材料请使用你自己的真题/试卷（系统不编造题目）；完成后到 Tests 页录入分项成绩。'}],
              completion='self_check'),
            S('test_review', '归因与达标判定', '录入成绩后回来核对结论。', 10, [
                {'type': 'list', 'title': '归因要求', 'items': ['每道错题标注错误类型',
                                                              '统计最弱考点', '未达标登记为 Level 2 局部调整']}],
              completion='self_check'),
        ]
    if ttype == 'review':
        return [
            S('review_queue', '今日到期复习清单', '按顺序过一遍，做完在复习队列评分。', 10, [
                {'type': 'list', 'title': '今日重点', 'items': ['复习队列到期项', '当日错题重做',
                                                              '素材与考点回背']}]),
            S('wrong_questions', '错题重做', '连续两轮做对才划掉。', 12, [
                {'type': 'gap', 'mode': 'REFLECTION', 'text': '记录今天重做的错题与结果。'}],
              completion='self_check'),
            S('recite', '素材与考点回背', '回背今天的知识点与素材本。', 10, [
                {'type': 'rubric', 'title': '回背标准', 'items': ['能说出今日知识点的规则',
                                                                '能复述 3 个例句', '能说出 2 个易错点']}],
              completion='self_check'),
            S('record', '学习结果录入', '填写今日数据用于生成报告。', 5, [
                {'type': 'gap', 'mode': 'REFLECTION', 'text': '今天的困难、感受与自我评价。'}],
              completion='self_check'),
        ]
    # setup / 其他
    return [
        S('setup', title or '准备任务', '按说明完成这一项。', min(budget, 20), [
            {'type': 'list', 'title': '操作要点', 'items': ['按任务描述执行', '完成后记录结果与备注']},
            {'type': 'gap', 'mode': 'REFLECTION', 'text': '完成情况与备注'}],
          completion='self_check'),
    ]


def fit_budget(steps, budget):
    """把 core 步骤分钟缩放到不超过任务预算（模拟真实模型遵守时间约束）"""
    core = [s for s in steps if s.get('tier', 'core') == 'core']
    total = sum(s.get('estimated_minutes', 1) for s in core)
    if not core or total <= budget:
        return steps
    acc = 0
    for i, s in enumerate(core):
        v = max(1, budget - acc) if i == len(core) - 1 else max(1, round(s.get('estimated_minutes', 1) * budget / total))
        s['estimated_minutes'] = v
        acc += v
    return steps


def build_content(req, model):
    """根据请求中的任务快照生成 lesson-content-1 结构"""
    tasks = req.get('tasks') or []
    if model == 'mock-missing-task' and tasks:
        tasks = tasks[:-1]   # 每批都故意漏掉最后一个任务，用于验证「漏任务」检查
    out = {'schema_version': 'lesson-content-1', 'prompt_version': 'lesson-prompt-v2',
           'day_number': req.get('day_number'), 'plan_version': req.get('plan_version'),
           'tasks': []}
    for t in tasks:
        budget = int(t.get('estimated_minutes') or 30)
        out['tasks'].append({
            'task_id': t.get('task_id'),
            'title': t.get('title', ''),
            'objective': (t.get('objective') or '')[:200],
            'steps': fit_budget(_steps_for(t), budget),
        })
    return out


MAX_MOCK_BODY = 16 * 1024 * 1024


def _extract_message_text(content):
    """兼容纯文本与多模态内容块列表，避免 re.search 遇 list 触发 TypeError。"""
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts = []
        for part in content:
            if isinstance(part, dict) and part.get('type') == 'text' and isinstance(part.get('text'), str):
                parts.append(part['text'])
        return '\n'.join(parts)
    if content is None:
        return ''
    return str(content)


def _mock_translate_english(all_text, messages, model):
    """响应 AI.translateEnglish（含 meaning_only 去剧透句意模式与默认精译模式）。"""
    if model == 'mock-bad-json':
        return 'Sure! Here is translation: {"translation": "模拟译文", invalid json,,,'
    if model == 'mock-truncate':
        return '{"translation": "模拟截断译文'

    user_text = '\n'.join(
        _extract_message_text(m.get('content'))
        for m in messages if m.get('role') == 'user'
    )
    sent_m = re.search(r'【待翻译英文】[：:]\s*(.*)', user_text, re.S)
    sentence = sent_m.group(1).strip() if sent_m else ''
    lower_sent = sentence.lower()
    is_meaning_only = any(k in all_text for k in (
        '防剧透硬约束', '仅输出防剧透中文句意', '轻量句意助教',
        'structure 必须固定为 null', 'structure 必须输出 null'
    ))

    phrase_bank = [
        ('by the time', 'conj.phr', '到……时候'),
        ('in order to', 'phr.', '为了'),
        ('as soon as', 'conj.phr', '一……就'),
        ('even though', 'conj.phr', '尽管'),
        ('as well as', 'phr.', '以及'),
        ('not only', 'conj.phr', '不仅'),
        ('at the same time', 'phr.', '同时'),
        ('on the other hand', 'phr.', '另一方面'),
    ]
    words = []
    seen_words = set()
    for phrase, pos, meaning in phrase_bank:
        if phrase in lower_sent and len(words) < 5:
            words.append({'word': phrase, 'pos': pos, 'meaning': meaning, 'note': ''})
            seen_words.add(phrase)

    stop_words = {
        'that', 'this', 'with', 'from', 'have', 'were', 'been', 'will', 'would',
        'could', 'should', 'there', 'their', 'they', 'them', 'what', 'when',
        'where', 'which', 'while', 'about', 'into', 'over', 'after', 'before',
        'last', 'night', 'local', 'many', 'more', 'most', 'some', 'such', 'very'
    }
    for tok in re.findall(r"[A-Za-z][A-Za-z'-]{3,}", sentence):
        key = tok.lower()
        if key in stop_words or key in seen_words:
            continue
        seen_words.add(key)
        words.append({
            'word': tok,
            'pos': 'v./n.',
            'meaning': '（模拟释义）' + tok,
            'note': ''
        })
        if len(words) >= 4:
            break

    if len(words) < 2:
        for fallback_w, fallback_pos, fallback_m in (
            ('context', 'n.', '语境；背景'),
            ('meaning', 'n.', '意思；含义'),
        ):
            if fallback_w not in seen_words:
                words.append({'word': fallback_w, 'pos': fallback_pos, 'meaning': fallback_m, 'note': ''})
                seen_words.add(fallback_w)
            if len(words) >= 2:
                break

    has_blank = bool(re.search(r'_{2,}|\[\s*_{2,}\s*\]|\(\s*\)', sentence))
    if is_meaning_only:
        translation = (
            '（模拟句意）句中描述相关主体与 [ ___ ] 对应的动作场景。'
            if has_blank
            else '（模拟句意）该句平实陈述了语境中的核心内容。'
        )
        return json.dumps({
            'translation': translation,
            'words': words[:5],
            'structure': None
        }, ensure_ascii=False)

    snippet = sentence[:80] if sentence else 'The sentence expresses the core meaning.'
    return json.dumps({
        'translation': '（模拟精译）' + snippet,
        'words': words[:5],
        'structure': {
            'pattern': '主干 + 修饰成分',
            'backbone': sentence[:60] if sentence else 'S + V + O',
            'clauses': [
                {'role': '主句', 'text': sentence[:60] if sentence else 'Main clause', 'explain': '表达全句核心语义'}
            ],
            'tip': '先抓主谓主干，再顺读定状修饰。'
        }
    }, ensure_ascii=False)


class Handler(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    timeout = 60

    def log_message(self, fmt, *args):
        pass

    def _send(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        if getattr(self, 'close_connection', False):
            self.send_header('Connection', 'close')
        try:
            self.end_headers()
            self.wfile.write(body)
        except ConnectionError:
            pass   # 客户端已断开（例如超时测试），属于预期情况

    def do_GET(self):
        p = urllib.parse.urlsplit(self.path).path
        if p.endswith('/models'):
            return self._send(200, {'object': 'list', 'data': [
                {'id': 'mock-ok'}, {'id': 'mock-bad-json'}, {'id': 'mock-missing-task'},
                {'id': 'mock-truncate'}, {'id': 'mock-500'}, {'id': 'mock-slow'}, {'id': 'mock-vague'},
                {'id': 'mock-grade-correct'}, {'id': 'mock-grade-wrong'}]})
        self._send(404, {'error': {'message': 'not found'}})

    def do_POST(self):
        p = urllib.parse.urlsplit(self.path).path
        if not p.endswith('/chat/completions'):
            return self._send(404, {'error': {'message': 'only /v1/chat/completions is supported; path=%s' % p}})
        if self.headers.get('Transfer-Encoding'):
            self.close_connection = True
            return self._send(400, {'error': {'message': 'chunked body not supported'}})
        try:
            n = int(self.headers.get('Content-Length') or 0)
        except (TypeError, ValueError):
            self.close_connection = True
            return self._send(400, {'error': {'message': 'invalid content-length'}})
        if n <= 0 or n > MAX_MOCK_BODY:
            self.close_connection = True
            return self._send(400, {'error': {'message': 'invalid content-length'}})
        try:
            raw = self.rfile.read(n)
            if len(raw) < n:
                self.close_connection = True
                return self._send(400, {'error': {'message': 'incomplete request body'}})
            body = json.loads(raw.decode('utf-8'))
        except Exception:                                      # noqa: BLE001
            return self._send(400, {'error': {'message': 'bad request json'}})
        if not isinstance(body, dict):
            return self._send(400, {'error': {'message': 'request body must be json object'}})

        auth = self.headers.get('Authorization') or ''
        if auth != 'Bearer ' + EXPECTED_KEY:
            return self._send(401, {'error': {'message': 'invalid api key', 'type': 'invalid_request_error'}})

        model = body.get('model') or 'mock-ok'
        if model == 'mock-500':
            return self._send(500, {'error': {'message': 'simulated upstream failure'}})
        if model == 'mock-slow':
            time.sleep(40)

        # 检查是否为翻译 / 判题请求
        raw_messages = body.get('messages')
        messages = [m for m in raw_messages if isinstance(m, dict)] if isinstance(raw_messages, list) else []
        all_text = ' '.join(_extract_message_text(m.get('content')) for m in messages)
        is_translate = ('【待翻译英文】' in all_text and '"translation"' in all_text)
        is_chinese_eval = any(k in all_text for k in (
            '语文阅卷组长', '采意赋分', '思维漏洞', '苏格拉底式启发',
            '【学生提交作答', '费曼概括', '潜台词', '非形式逻辑', '文学细读',
            '思辨写作导师', '二稿增量复评说明', '文言教学诊断专家'
        ))
        is_grading = any(k in all_text for k in ('阅卷组长', '高考阅卷', '作答进行专业评判', '【学生作答】', '【题型】', '【评分要点', '【参考解析推导】'))

        if is_translate:
            content = _mock_translate_english(all_text, messages, model)
        elif is_chinese_eval:
            if model == 'mock-bad-json':
                content = 'Sure! Here is the evaluation: {"score": {"earned": 4, "total": 6}, this is not valid json,,,'
            elif model == 'mock-truncate':
                content = '{"score": {"earned": 4, "total": 6}, "key_points": [{"point": "论证结构"'
            else:
                stu_m = re.search(r'【学生提交作答.*?】：\s*(.*?)(?=\n【|\Z)', all_text, re.S)
                stu_ans = stu_m.group(1).strip() if stu_m else ''
                mat_m = re.search(r'材料选文：\s*(.*?)(?=\n\n题目设问|\n题目设问|\Z)', all_text, re.S)
                mat_text = mat_m.group(1).strip() if mat_m else ''

                score_m = re.search(r'分值[：:]\s*(\d+)', all_text)
                total = int(score_m.group(1)) if score_m else (60 if '60' in all_text or '写作' in all_text else 6)

                ans_len = len(stu_ans)
                if total == 60:
                    earned = 50 if ans_len >= 800 else (42 if ans_len >= 400 else 32)
                else:
                    earned = max(1, int(total * 0.83)) if ans_len >= 60 else (max(1, int(total * 0.67)) if ans_len >= 20 else max(1, int(total * 0.5)))
                percentage = int(round((earned / total) * 100)) if total > 0 else 0

                stu_snippet = stu_ans[:16] if len(stu_ans) >= 8 else (stu_ans or '作答关键表述')
                mat_snippet = ''
                if mat_text:
                    lines = [ln.strip() for ln in mat_text.splitlines() if ln.strip() and not ln.strip().startswith('【P')]
                    if lines and len(lines[0]) >= 10:
                        mat_snippet = lines[0][:18]

                key_points = [
                    {
                        'point': '核心观点与关键论证链条',
                        'standard_meaning': '论点鲜明，因果机制严密，材料论据支撑充分',
                        'student_performance': 'hit' if earned >= total * 0.75 else 'partial',
                        'analysis': '作答能够较为准确地围绕设问要求推进推导演示。'
                    },
                    {
                        'point': '概念界定与深层思辨张力',
                        'standard_meaning': '破除二元对立或望文生义，揭示深层矛盾与动力机制',
                        'student_performance': 'hit' if earned >= total * 0.85 else ('partial' if earned >= total * 0.6 else 'miss'),
                        'analysis': '初步触及核心辩证要义，思维具有一定思辨深度。'
                    }
                ]

                thinking_flaws = []
                if earned < total:
                    thinking_flaws.append({
                        'flaw_type': '概念外延滑移或推导前提未明',
                        'student_quote': stu_snippet,
                        'text_evidence': mat_snippet or '材料关键证据句',
                        'diagnosis': '作答在论证过程中存在跳跃，未充分阐释论据如何必然推导出核心论点。'
                    })

                socratic_guidance = [
                    {
                        'trigger_word': '逻辑推演关键节点',
                        'inquiry': '在当前结论成立的前提下，是否考虑到了限制性条件或反向变量的制约？',
                        'exploration_hint': '回到原文对照限定词与转折词，进一步审视因果传导的充要性。'
                    }
                ]

                res_obj = {
                    'score': {'earned': earned, 'total': total, 'percentage': percentage},
                    'key_points': key_points,
                    'thinking_flaws': thinking_flaws,
                    'socratic_guidance': socratic_guidance,
                    'rewrite_suggestions': '建议在二稿重写时强化概念内涵界定，补足论证传导机制，消除空洞术语。'
                }

                if '二稿' in all_text:
                    res_obj['flaw_elimination'] = {
                        'status': 'partially_eliminated',
                        'judgment': '二稿已有效修正一稿的部分思维漏洞，论证因果链条明显更为紧凑。'
                    }
                    res_obj['incremental_score'] = {
                        'improved': True,
                        'delta': 2,
                        'judgment': '二稿较一稿提分 +2 分。'
                    }

                content = json.dumps(res_obj, ensure_ascii=False)
        elif is_grading:
            if model == 'mock-bad-json':
                content = 'Sure! Here is the grading: {"correct": true, this is not valid json,,,'
            elif model == 'mock-missing-task':
                content = json.dumps({'thought': '缺少 correct 字段', 'solution': '解析', 'standard_answer': '答案'}, ensure_ascii=False)
            elif model == 'mock-truncate':
                content = '{"correct": true, "thought": "输出被中断'
            elif model == 'mock-grade-wrong':
                content = json.dumps({
                    'correct': False,
                    'thought': '诊断分析：学生作答遗漏了核心物理规律与关键得分点，存在实质性概念混淆。',
                    'solution': '高考规范解答：明确已知条件，分步列出关键方程并推导得出标准结论。',
                    'standard_answer': '标准参考答案'
                }, ensure_ascii=False)
            elif model == 'mock-grade-correct':
                content = json.dumps({
                    'correct': True,
                    'thought': '诊断分析：学生作答概念清晰，论证链条完整，计算准确无误。',
                    'solution': '高考规范解答：步骤完整，逻辑严密。',
                    'standard_answer': '标准参考答案'
                }, ensure_ascii=False)
            else:
                # 智能识别学生作答与标准答案
                std_m = re.search(r'【标准答案】[：:]\s*(.*?)(?=\n【|\Z)', all_text, re.S)
                std_ans = std_m.group(1).strip() if std_m else ''
                stu_m = re.search(r'【学生作答】[：:]\s*(.*?)(?=\n【|\Z)', all_text, re.S)
                stu_ans = stu_m.group(1).strip() if stu_m else ''
                analysis_m = re.search(r'【参考解析推导】[：:]\s*(.*?)(?=\n【|\Z)', all_text, re.S)
                analysis_text = analysis_m.group(1).strip() if analysis_m else ''

                norm_stu = re.sub(r'\s+', '', stu_ans).lower()
                norm_std = re.sub(r'\s+', '', std_ans).lower()

                is_wrong_cue = any(w in stu_ans for w in ('挂上钩码', '错误', '不会', '加速下滑', '不知道', 'wrong')) or \
                               (len(stu_ans) == 0 or stu_ans == '（学生未作答或留空）') or \
                               ('∀x∈r' in all_text.lower() and norm_stu.startswith('∀'))

                if is_wrong_cue:
                    correct = False
                    thought = '诊断分析：学生作答未能命中核心判据或推导存在逻辑断裂，建议仔细核对官方参考推导步骤。'
                elif norm_std and (norm_stu == norm_std or norm_std in norm_stu or norm_stu in norm_std):
                    correct = True
                    thought = '诊断分析：学生作答准确命中了核心答案与关键推导要点，表述清晰规范。'
                elif len(stu_ans) >= 6 and not any(w in stu_ans for w in ('错', '差', '疑')):
                    correct = True
                    thought = '诊断分析：学生作答分析论证充分，物理过程与数学模型构建正确。'
                else:
                    correct = False
                    thought = '诊断分析：学生作答未能完整命中得分要点，存在概念混淆或因果逻辑断层。'

                sol = analysis_text or ('高考规范解答：\n1. 明确物理规律/化学反应/数学公式；\n2. 代入条件分步计算；\n3. 结论：' + (std_ans or '标准参考结论。'))
                content = json.dumps({
                    'correct': correct,
                    'thought': thought,
                    'solution': sol,
                    'standard_answer': std_ans or '标准答案'
                }, ensure_ascii=False)
        else:
            # 从最后一条 user 消息里取出机器可读的请求对象
            req = {}
            for m in messages:
                txt = _extract_message_text(m.get('content'))
                mm = re.search(r'<<<REQUEST_JSON>>>\s*(\{.*?\})\s*<<<END_REQUEST_JSON>>>', txt, re.S)
                if mm:
                    try:
                        parsed_req = json.loads(mm.group(1))
                        if isinstance(parsed_req, dict):
                            req = parsed_req
                    except Exception:                              # noqa: BLE001
                        pass

            if model == 'mock-bad-json':
                content = 'Sure! Here is the lesson: {this is not valid json,,,'
            elif model == 'mock-vague':
                content = json.dumps({'schema_version': 'lesson-content-1', 'tasks': [
                    {'task_id': (req.get('tasks') or [{}])[0].get('task_id'),
                     'steps': [{'step_type': 'explanation', 'title': '自学', 'instruction': '请自行查找资料',
                                'estimated_minutes': 5, 'content': [{'type': 'text', 'body': '阅读教材'}],
                                'questions': []}]}]}, ensure_ascii=False)
            else:
                content = json.dumps(build_content(req, model), ensure_ascii=False)

        resp = {'id': 'chatcmpl-mock', 'object': 'chat.completion', 'model': model,
                'choices': [{'index': 0, 'message': {'role': 'assistant', 'content': content},
                             'finish_reason': 'length' if model == 'mock-truncate' else 'stop'}],
                'usage': {'prompt_tokens': 500, 'completion_tokens': 800, 'total_tokens': 1300}}
        self._send(200, resp)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--host', default='127.0.0.1')
    ap.add_argument('--port', type=int, default=8910)
    a = ap.parse_args()
    srv = ThreadingHTTPServer((a.host, a.port), Handler)
    srv.daemon_threads = True
    print('模拟 AI 服务（仅测试用）： http://%s:%d/v1/chat/completions' % (a.host, a.port))
    print('  密钥（Authorization: Bearer）必须为 %s' % EXPECTED_KEY)
    print('  故障注入模型名：mock-bad-json / mock-missing-task / mock-truncate / mock-500 / mock-slow / mock-vague')
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        srv.server_close()


if __name__ == '__main__':
    main()
