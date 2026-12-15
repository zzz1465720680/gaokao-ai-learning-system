# -*- coding: utf-8 -*-
"""
qbdata/grammar_remediation.py — 错题变式题（REMEDIATION · V5 §27）

为 20 个 CORE 语法知识点各提供 1 道「同知识点、不同语境」的变式题，
用于在学生做错原题后检验「记住答案」还是「真正掌握」。
每道题的选项刻意保留原题中最高频的错因，便于诊断。

purpose 全部为 REMEDIATION，difficulty 2–3。
"""
from _common import (mcq, fill, REMEDIATION, PRACTICE)

G = 'Grammar'

QUESTIONS = {

    'GRAM-0001': [
        mcq('变式题：The cake ____ sweet and soft, so all the children like it.',
            {'A': 'tastes', 'B': 'tastes sweetly', 'C': 'is tasted', 'D': 'tasting'},
            'A',
            'taste 在此是系动词（尝起来），后接形容词 sweet 作表语，不接副词。'
            '这里 sweet and soft 说明蛋糕的性质，用形容词作表语；系动词的表语并不限于形容词，如 be/become 也可接名词短语。',
            {'A': '正确。系动词 tastes + 形容词表语。',
             'B': 'sweetly 不能代替这里说明蛋糕性质的形容词表语；这不等于系动词在任何位置都不能与副词共现。',
             'C': 'is tasted 把系动词误作实义动词使用被动，不成立。',
             'D': 'tasting 是非谓语，句中缺少谓语。'},
            2, REMEDIATION, common_wrong_answers=['B：原题错在 sound + well，这里换成 taste + sweetly，错因相同'],
            error_types=[G], estimated_time=40, tags=['系动词', '错题变式']),
    ],

    'GRAM-0002': [
        mcq('变式题：The building ____ last year is now the tallest in our city.',
            {'A': 'completed', 'B': 'completes', 'C': 'was completed', 'D': 'completing'},
            'A',
            'completed last year 修饰名词 building，是后置定语（过去分词短语）。'
            '本句主句谓语是 is；空处修饰 building，且没有关系词引入从句，也不是并列谓语，所以用非谓语。'
            '若加入关系词可写成 The building that was completed last year ...；不能说所有修饰名词的从句都没有谓语。',
            {'A': '正确。过去分词短语作后置定语。',
             'B': '当前没有关系词引入定语从句，completes 不能直接放在此后置修饰位置；主动意义也不符。',
             'C': 'was completed 若作定语从句谓语需加关系词 that/which；当前结构没有该连接。',
             'D': 'completing 表主动，而 building 是被完工的对象。'},
            3, REMEDIATION, common_wrong_answers=['C：原题错在 stands there，这里错在 was completed，都是「后置定语写成谓语」'],
            error_types=[G], estimated_time=45, tags=['后置定语', '错题变式']),
    ],

    'GRAM-0003': [
        mcq('变式题：Neither the students nor the teacher ____ aware of the sudden change.',
            {'A': 'are', 'B': 'is', 'C': 'were', 'D': 'be'},
            'B',
            'neither ... nor ... 连接主语时遵循就近原则，与最近的主语 the teacher（单数）一致，故用 is。'
            '同 GRAM-0003 的核心规则：关联连词连接主语时的就近原则。',
            {'A': 'are 与最近的主语 the teacher 不一致。',
             'B': '正确。就近原则，与 the teacher 一致。',
             'C': 'were 时态不符，且与单数主语不一致。',
             'D': 'be 不能单独作谓语。'},
            2, REMEDIATION, common_wrong_answers=['A：原题错在把两个主语相加当复数，这里换成 neither...nor，错因相同'],
            error_types=[G], estimated_time=40, tags=['就近原则', '错题变式']),
    ],

    'GRAM-0004': [
        mcq('变式题：By the time the ambulance arrived, the injured man ____ unconscious.（请选择用动词形式明确呈现“到救护车到达时已经失去意识”的选项。）',
            {'A': 'becomes', 'B': 'became', 'C': 'had become', 'D': 'has become'},
            'C',
            '题目要求从救护车到达这一过去参照点回看已经发生的状态变化，因此用 had become。'
            'by the time 给出截止点，具体时态仍要结合动作关系与表达目标；不是见到 by 就自动选过去完成时。',
            {'A': 'becomes 与过去语境矛盾。',
             'B': 'became 只用一般过去时叙述状态变化；本题要求用形式明确呈现到达时已经失去意识，had become 更符合这一目标。',
             'C': '正确。had become 明确呈现该过去参照点之前已发生的状态变化。',
             'D': 'has become 的参照点是现在。'},
            3, REMEDIATION, common_wrong_answers=['B：忽略本题要求明确呈现截至过去参照点的已完成情况，机械地把两个动词都写成一般过去时'],
            error_types=[G], estimated_time=45, tags=['by the time', '错题变式']),
    ],

    'GRAM-0005': [
        mcq('变式题：The physics teacher told us that light ____ much faster than sound.',
            {'A': 'travelled', 'B': 'travels', 'C': 'had travelled', 'D': 'was travelling'},
            'B',
            '光速快于声速是自然规律，必须用一般现在时 travels，不受主句 told 的影响。'
            '同 GRAM-0005 的核心规则：客观真理永远用一般现在时。',
            {'A': 'travelled 把客观真理误改为过去时。',
             'B': '正确。客观真理用一般现在时。',
             'C': 'had travelled 违反客观真理规则。',
             'D': 'was travelling 表过去正在进行，不成立。'},
            2, REMEDIATION, common_wrong_answers=['A：原题错在水 boil 误用过去时，此处错因完全相同'],
            error_types=[G], estimated_time=40, tags=['客观真理', '错题变式']),
    ],

    'GRAM-0007': [
        mcq('变式题：My grandfather ____ the Party for over forty years.',
            {'A': 'has joined', 'B': 'joined', 'C': 'has been in', 'D': 'joins'},
            'C',
            'join 是终止性动词，不能与 for over forty years 这类时间段连用，'
            '须换成延续性的 be in。同 GRAM-0007 的核心规则：终止性动词不能与时间段连用。',
            {'A': 'has joined 中 joined 为终止性动词，不能与 for + 时间段连用。',
             'B': 'joined 无法体现持续四十年。',
             'C': '正确。be in 是延续性表达。',
             'D': 'joins 与 for + 时间段矛盾。'},
            3, REMEDIATION, common_wrong_answers=['A：原题错在 join the army for three years，此处错因相同'],
            error_types=[G], estimated_time=45, tags=['终止性动词', '错题变式']),
    ],

    'GRAM-0010': [
        mcq('变式题：The film ____ when we got to the cinema, so we missed the beginning.',
            {'A': 'began', 'B': 'had begun', 'C': 'has begun', 'D': 'begins'},
            'B',
            '「电影开演」发生在「我们到电影院」之前，属「过去的过去」，用过去完成时 had begun。'
            '同 GRAM-0010 的核心规则：先判断动作先后关系再定时态。',
            {'A': 'began 无法体现先于 got to 的先后关系。',
             'B': '正确。动作发生在过去某时之前。',
             'C': 'has begun 的参照点是现在。',
             'D': 'begins 与过去语境矛盾。'},
            3, REMEDIATION, common_wrong_answers=['A：原题错在缺少过去完成时，此处错因相同'],
            error_types=[G, 'Logic'], estimated_time=45, tags=['动作先后', '错题变式']),
    ],

    'GRAM-0011': [
        mcq('变式题：A serious traffic accident ____ on this road last Sunday.',
            {'A': 'was occurred', 'B': 'occurred', 'C': 'was occurring', 'D': 'has occurred'},
            'B',
            'occur 是不及物动词，没有被动语态，也不能用于进行时的被动。'
            '同 GRAM-0011 的核心规则：不及物动词无被动。',
            {'A': 'was occurred 给不及物动词强加被动，不成立。',
             'B': '正确。不及物动词用主动形式，配 last Sunday 用一般过去时。',
             'C': 'was occurring 时态不符合「上周日发生」这一单次事件。',
             'D': 'has occurred 与明确过去时间 last Sunday 冲突。'},
            3, REMEDIATION, common_wrong_answers=['A：原题错在 was happened，此处换成 was occurred，错因完全相同'],
            error_types=[G], estimated_time=45, tags=['不及物动词无被动', '错题变式']),

        mcq('Chinese ____ by more and more people around the world these years.',
            {'A': 'speaks', 'B': 'is spoken', 'C': 'spoke', 'D': 'is speaking'},
            'B',
            'Chinese 与 speak 是被动关系（中文被说），these years 表持续到现在，'
            '用一般现在时的被动语态 is spoken。',
            {'A': 'speaks 是主动形式，成了「中文说别人」。',
             'B': '正确。一般现在时被动 is spoken。',
             'C': 'spoke 是过去时主动，时态语态均不符。',
             'D': 'is speaking 是主动进行，不成立。'},
            2, PRACTICE, common_wrong_answers=['A：忽略中文是被说的对象'],
            error_types=[G], estimated_time=40, tags=['一般现在时被动', '主被动判断']),

        mcq('A warning sign ____ up on the door yesterday to remind visitors of the wet floor.',
            {'A': 'put', 'B': 'was put', 'C': 'has put', 'D': 'is putting'},
            'B',
            'sign 与 put up 是被动关系（牌子被挂上），yesterday 表过去，'
            '用一般过去时的被动语态 was put（put 的过去分词仍是 put）。',
            {'A': 'put 缺 be 动词，不能构成被动谓语。',
             'B': '正确。was put up 过去被动，put 各形式同形。',
             'C': 'has put 主动且时态不符。',
             'D': 'is putting 主动进行，不符。'},
            3, PRACTICE, common_wrong_answers=['A：不知道 put 的过去分词仍是 put，误以为缺了 done 形式'],
            error_types=[G], estimated_time=45, tags=['过去被动', '不规则动词']),

        fill('Rice ____ (grow) in the south of China every spring.',
             'is grown',
             'rice 与 grow 是被动关系（水稻被种植），every spring 表经常性情况，'
             '用一般现在时的被动语态 is grown。',
             2, PRACTICE, common_wrong_answers=['grows：忽略水稻是「被种植」的；is growing：进行时不合语境'],
             error_types=[G], estimated_time=40, tags=['一般现在时被动', '主被动判断']),
    ],

    'GRAM-0101': [
        mcq('变式题：The problem ____ at the meeting yesterday remains unsolved.',
            {'A': 'was discussed', 'B': 'discussed', 'C': 'discusses', 'D': 'is discussed'},
            'B',
            '句中已有谓语 remains，discuss 必须降级为非谓语。the problem 与 discuss 是被动关系，'
            '故用过去分词 discussed 作后置定语。同 GRAM-0101 的核心规则：先数谓语。',
            {'A': 'was discussed 是谓语形式，构成「一句两谓语」。',
             'B': '正确。过去分词作后置定语。',
             'C': 'discusses 是谓语形式，构成「一句两谓语」。',
             'D': 'is discussed 是谓语形式，构成「一句两谓语」。'},
            3, REMEDIATION, common_wrong_answers=['A：原题错在 sit 写成 sits，此处错因相同——没数谓语'],
            error_types=[G], estimated_time=45, tags=['数谓语', '错题变式']),
    ],

    'GRAM-0105': [
        mcq('变式题：He ran all the way home, only ____ that his parents had gone out.',
            {'A': 'finding', 'B': 'found', 'C': 'to find', 'D': 'find'},
            'C',
            'only + 不定式 表出乎意料的结果。同 GRAM-0105 的核心规则：only to do 表意外结果。',
            {'A': 'finding 表伴随，无法表达「没想到」的意外语气。',
             'B': 'found 是谓语形式，句中已有 ran。',
             'C': '正确。only to find 表意外结果。',
             'D': 'find 是谓语形式，构成「一句两谓语」。'},
            3, REMEDIATION, common_wrong_answers=['A：原题错在选 finding，此处错因相同'],
            error_types=[G], estimated_time=45, tags=['only to do', '错题变式']),
    ],

    'GRAM-0110': [
        mcq('变式题：____ the whole story, she burst into laughter.',
            {'A': 'Heard', 'B': 'Hearing', 'C': 'To hear', 'D': 'Hear'},
            'B',
            'she 与 hear 是主动关系（她听到），用现在分词 Hearing 作时间状语。'
            '同 GRAM-0110 的核心规则：主动关系用 doing。',
            {'A': 'Heard 表被动，she 是主动听到的一方。',
             'B': '正确。主动关系用现在分词。',
             'C': 'To hear 表目的，句意不通。',
             'D': 'Hear 是谓语形式，构成「一句两谓语」。'},
            2, REMEDIATION, common_wrong_answers=['A：原题错在选 Heard，此处错因相同'],
            error_types=[G], estimated_time=40, tags=['分词作状语', '错题变式']),
    ],

    'GRAM-0111': [
        mcq('变式题：____ in a simple style, the book sells well among teenagers.',
            {'A': 'Writing', 'B': 'Written', 'C': 'To write', 'D': 'Write'},
            'B',
            'the book 与 write 是被动关系（书被写），用过去分词 Written 作状语。'
            '同 GRAM-0111 的核心规则：被动关系用 done。',
            {'A': 'Writing 表主动，书不能主动写。',
             'B': '正确。被动关系用过去分词。',
             'C': 'To write 表目的，句意不通。',
             'D': 'Write 是谓语形式，构成「一句两谓语」。'},
            2, REMEDIATION, common_wrong_answers=['A：原题错在选主动形式，此处错因相同'],
            error_types=[G], estimated_time=40, tags=['分词作状语', '错题变式']),
    ],

    'GRAM-0112': [
        mcq('变式题：____ several times, the plan still needs improving.',
            {'A': 'Testing', 'B': 'Tested', 'C': 'To test', 'D': 'Test'},
            'B',
            '按三步流程：① 句中已有谓语 needs → 该空为非谓语；② the plan 与 test 是被动关系'
            '（方案被测试）→ 用过去分词；③ 不表目的，不用 to do。故填 Tested。',
            {'A': 'Testing 表主动，the plan 不能主动测试。',
             'B': '正确。被动关系用过去分词。',
             'C': 'To test 表目的，句意不通。',
             'D': 'Test 是谓语形式，构成「一句两谓语」。'},
            3, REMEDIATION, common_wrong_answers=['A：跳过第二步的主动被动判断，直接凭语感选 doing'],
            error_types=[G], estimated_time=45, tags=['三步流程', '错题变式']),
    ],

    'GRAM-0113': [
        mcq('变式题：____ from the moon, the earth appears as a blue and white ball.',
            {'A': 'Seeing', 'B': 'Seen', 'C': 'To see', 'D': 'See'},
            'B',
            'the earth 与 see 是被动关系，用过去分词 Seen 作状语。'
            '此处同时检验「分词悬垂」：逻辑主语必须是 the earth 而不是 the moon。'
            '同 GRAM-0113 的核心规则：分词逻辑主语必须与主句主语一致且关系正确。',
            {'A': 'Seeing 表主动，且逻辑主语会变成 the earth，地球不能「看」。',
             'B': '正确。被动关系用过去分词。',
             'C': 'To see 表目的，句意不通。',
             'D': 'See 是谓语形式，构成「一句两谓语」。'},
            3, REMEDIATION, common_wrong_answers=['A：原题错在选主动形式，此处错因相同'],
            error_types=[G], estimated_time=45, tags=['分词悬垂', '错题变式']),
    ],

    'GRAM-0201': [
        mcq('变式题：This is the only dictionary ____ can help you solve the puzzle.',
            {'A': 'which', 'B': 'what', 'C': 'that', 'D': 'who'},
            'C',
            '先行词被 the only 修饰时，关系代词只能用 that。'
            '同 GRAM-0201 的核心规则：the only / 最高级 / 序数词 / the very 之后只能用 that。',
            {'A': 'the only 修饰先行词时不能用 which。',
             'B': 'what 不能引导定语从句。',
             'C': '正确。the only 后只能用 that。',
             'D': 'who 只能指人，此处先行词是 dictionary。'},
            3, REMEDIATION, common_wrong_answers=['A：原题错在最高级后用 which，此处换成 the only，错因相同'],
            error_types=[G], estimated_time=45, tags=['只能用 that', '错题变式']),
    ],

    'GRAM-0203': [
        mcq('变式题：____ the manager said at the meeting made all of us confused.',
            {'A': 'That', 'B': 'What', 'C': 'Which', 'D': 'It'},
            'B',
            '从句 the manager said at the meeting 中 said 缺宾语，成分不完整，'
            '用 what 引导主语从句并在从句中作宾语。同 GRAM-0203 的核心规则：缺成分用 what。',
            {'A': 'that 引导主语从句时不充当成分，此处从句缺宾语。',
             'B': '正确。从句缺宾语用 what。',
             'C': 'which 表选择范围，句意不通。',
             'D': 'It 不能引导从句。'},
            3, REMEDIATION, common_wrong_answers=['A：原题错在从句缺成分却填 that，此处错因相同'],
            error_types=[G], estimated_time=45, tags=['what/that', '错题变式']),
    ],

    'GRAM-0205': [
        mcq('变式题：We will not start the meeting ____ everyone ____ present.',
            {'A': 'until; is', 'B': 'until; will be', 'C': 'when; will be', 'D': 'unless; is'},
            'A',
            'not ... until 表「直到……才」；同时 until 引导的时间状语从句遵循主将从现，'
            '用一般现在时 is。同 GRAM-0205 的两条核心规则。',
            {'A': '正确。not ... until + 主将从现。',
             'B': 'until 从句误用了 will，违反主将从现。',
             'C': 'when 无法表达「直到……才」，且从句误用 will。',
             'D': 'unless 表「除非」，与句意矛盾。'},
            3, REMEDIATION, common_wrong_answers=['B：原题错在从句误用 will，此处错因相同'],
            error_types=[G], estimated_time=45, tags=['主将从现', 'not...until', '错题变式']),
    ],

    'GRAM-0301': [
        mcq('变式题：It took us ____ hour and ____ half to finish the task.',
            {'A': 'a; a', 'B': 'an; a', 'C': 'an; an', 'D': 'a; an'},
            'B',
            'hour 的 h 不发音，首音素为元音 /aʊ/，用 an；half 的首音素为辅音 /h/，用 a。'
            '同 GRAM-0301 的核心规则：a/an 看发音不看字母。',
            {'A': 'hour 前应用 an。',
             'B': '正确。hour 用 an，half 用 a。',
             'C': 'half 首音素为辅音 /h/，应用 a。',
             'D': '两个都错。'},
            3, REMEDIATION, common_wrong_answers=['A：原题错在看字母不看发音，此处错因相同'],
            error_types=[G], estimated_time=45, tags=['a/an 音素判断', '错题变式']),
    ],

    'GRAM-0304': [
        mcq('变式题：She is quite different ____ her twin sister ____ character.',
            {'A': 'from; in', 'B': 'with; on', 'C': 'from; on', 'D': 'to; in'},
            'A',
            'be different from 是固定搭配（与……不同）；in character 表「在性格方面」，'
            '介词靠固定搭配记忆。同 GRAM-0304 的核心规则：介词选择取决于固定搭配。',
            {'A': '正确。different from + in character。',
             'B': 'be different with 不成立。',
             'C': 'on character 不成立。',
             'D': 'be different to 在英式英语中偶见，但高考标准为 from。'},
            3, REMEDIATION, common_wrong_answers=['D：原题错在忽略固定搭配，此处错因相同'],
            error_types=[G], estimated_time=45, tags=['固定搭配', '错题变式']),
    ],

    'GRAM-0501': [
        mcq('变式题：To our great ____, the team won the championship at last.',
            {'A': 'surprised', 'B': 'surprising', 'C': 'surprise', 'D': 'surprisingly'},
            'C',
            'to one\'s + 名词 是固定结构，表示「令某人……的是」，'
            '故空格须填名词 surprise。同 GRAM-0501 的核心规则：先判断位置职能，再决定词性。',
            {'A': 'surprised 是形容词，不能用于 to one\'s + 名词结构。',
             'B': 'surprising 是形容词，不能用于该结构。',
             'C': '正确。to one\'s surprise 为固定搭配，需要名词。',
             'D': 'surprisingly 是副词，不能用于该结构。'},
            3, REMEDIATION, common_wrong_answers=['A：原题错在忽略词性要求，此处错因相同'],
            error_types=[G], estimated_time=45, tags=['词性转换', '错题变式']),
    ],
}
