# -*- coding: utf-8 -*-
"""
qbdata/grammar_misc.py — 句型 / 成分 / 连词 / 冠词 / 介词 / 构词法题库（Batch 1 · P0）

覆盖知识点：
  GRAM-0001 五种基本句型
  GRAM-0002 句子成分划分
  GRAM-0003 并列句与并列连词
  GRAM-0013 主谓一致（Batch 2 · P1 补充）
  GRAM-0301 冠词 a / an / the
  GRAM-0304 介词与介词短语
  GRAM-0501 构词法：词性转换与派生
"""
from _common import (mcq, fill, LEARN, PRACTICE, REVIEW, ASSESSMENT,
                     DIAGNOSTIC, REMEDIATION, EXAM_SIM)

G = 'Grammar'

QUESTIONS = {

    # ============================================================ GRAM-0001 五种基本句型
    'GRAM-0001': [
        mcq('The soup tastes delicious. 这个句子属于哪种基本句型？',
            {'A': '主谓', 'B': '主系表', 'C': '主谓宾', 'D': '主谓宾补'},
            'B',
            'taste 在此是系动词（尝起来），后接形容词 delicious 作表语，构成「主系表」结构。'
            '判断关键：delicious 说明主语 the soup 的味道；tastes 在此连接主语与表语。不能把“后面有名词”当作排除系动词的标准，如 He is a doctor.。',
            {'A': '主谓句型可带状语，如 He runs fast.；本句 delicious 说明主语的性质，是表语，所以属于主系表。',
             'B': '正确。系动词 + 形容词表语。',
             'C': 'delicious 是形容词，不能作宾语。',
             'D': '宾补结构需要宾语，而此处没有宾语。'},
            1, LEARN, common_wrong_answers=['C：把系动词 taste 当成实义动词，把形容词误当宾语'],
            error_types=[G], estimated_time=40, tags=['系动词', '主系表']),

        mcq('She gave me a book. 这个句子属于哪种基本句型？',
            {'A': '主谓宾', 'B': '主谓双宾', 'C': '主谓宾补', 'D': '主系表'},
            'B',
            'give 后接两个宾语：me（间接宾语，指人）和 a book（直接宾语，指物），'
            '构成「主谓双宾」结构。',
            {'A': '主谓宾只有一个宾语，此处有两个。',
             'B': '正确。give sb sth 为双宾结构。',
             'C': '宾补是对宾语的补充说明，me 与 a book 之间没有说明关系。',
             'D': '没有系动词，不构成主系表。'},
            2, LEARN, common_wrong_answers=['C：把两个宾语误认为「宾语 + 宾补」'],
            error_types=[G], estimated_time=40, tags=['双宾语']),

        mcq('We made him our monitor. 这个句子属于哪种基本句型？',
            {'A': '主谓双宾', 'B': '主谓宾补', 'C': '主系表', 'D': '主谓'},
            'B',
            'our monitor 是对宾语 him 的身份补充说明，即「使他成为班长」，'
            '构成「主谓宾 + 宾语补足语」结构。判断关键：him 与 our monitor 指的是同一个人。',
            {'A': '双宾结构中两个宾语指不同对象，而 him 与 our monitor 是同一人。',
             'B': '正确。our monitor 是宾语补足语。',
             'C': '没有系动词。',
             'D': '主谓句型可带状语；本句 made 后有宾语 him 和说明其身份的宾补 our monitor，属于主谓宾补。'},
            2, PRACTICE, common_wrong_answers=['A：看到「动词 + 两个名词」就判为双宾'],
            error_types=[G], estimated_time=45, tags=['宾补', '双宾辨析']),

        fill('The music sounds ____ (beautiful) to everyone present.',
             'beautiful',
             'sound 是系动词（听起来），后面接形容词作表语，不能用副词。'
             '这是「系动词 + 形容词」的典型结构。',
             2, PRACTICE, common_wrong_answers=['beautifully：误把系动词当实义动词，用副词修饰'],
             error_types=[G], estimated_time=40, tags=['系动词 + 形容词', '高频易错']),

        mcq('下列句子中属于「主系表」结构的是：',
            {'A': 'He runs very fast.',
             'B': 'He is a doctor.',
             'C': 'He gave me a pen.',
             'D': 'He made me happy.'},
            'B',
            'B 中 is 是系动词，a doctor 是表语，构成主系表。'
            'A 是主谓（runs 为实义动词），C 是主谓双宾，D 是主谓宾补。',
            {'A': '主谓结构，fast 是状语修饰 runs。',
             'B': '正确。系动词 + 表语。',
             'C': '主谓双宾结构。',
             'D': '主谓宾补结构，happy 是宾语补足语。'},
            2, PRACTICE, common_wrong_answers=['D：把宾补 happy 误认为表语'],
            error_types=[G], estimated_time=45, tags=['句型辨析']),

        mcq('The leaves turn yellow in autumn. 句中的 turn 是：',
            {'A': '实义动词（转动）', 'B': '系动词（变得）', 'C': '助动词', 'D': '情态动词'},
            'B',
            'turn 后接形容词 yellow 作表语，说明主语的状态变化，是系动词。'
            '若 turn 是实义动词「转动」，后面应跟副词或介词短语，不能跟形容词。',
            {'A': '实义动词 turn 意为「转动」，后不接形容词。',
             'B': '正确。turn + 形容词，作系动词表「变得」。',
             'C': '助动词不能单独表意，此处 turn 有实际意义。',
             'D': '情态动词后接动词原形，与 yellow 不符。'},
            2, REVIEW, common_wrong_answers=['A：只记住 turn 的常用义「转动」，忽略它也可作系动词'],
            error_types=[G], estimated_time=40, tags=['系动词', '一词多义']),

        mcq('下列句子中【有语法错误】的一句是（判断系动词后的词性）：',
            {'A': 'It sounds good.',
             'B': 'It sounds well.',
             'C': 'He looks happy.',
             'D': 'The flower smells sweet.'},
            'B',
            'sound 是系动词，后接形容词作表语。well 作形容词时意为「健康的」，'
             '不能用来评价「听起来好不好」。B 应改为 It sounds good.',
            {'A': '正确。系动词 + 形容词。',
             'B': '错误（本题答案）。应用形容词 good。',
             'C': '正确。look + 形容词。',
             'D': '正确。smell + 形容词。'},
            3, DIAGNOSTIC, common_wrong_answers=['B：把 sound 当实义动词，用副词 well 修饰'],
            error_types=[G], estimated_time=50, tags=['系动词 + 形容词', '高频易错']),

        mcq('They elected him president of the club. 这个句子属于哪种基本句型？',
            {'A': '主谓宾', 'B': '主谓双宾', 'C': '主谓宾补', 'D': '主系表'},
            'C',
            'president of the club 补充说明宾语 him 的身份，构成主谓宾补结构。'
            '判断关键：him 与 president 指同一个人。',
            {'A': '主谓宾只有宾语，没有补足语。',
             'B': '双宾的两个宾语指不同对象。',
             'C': '正确。president of the club 是宾语补足语。',
             'D': '没有系动词。'},
            3, EXAM_SIM, common_wrong_answers=['B：看到动词后有两个名词成分就判为双宾'],
            error_types=[G], estimated_time=45, tags=['宾补', '句型判断']),
    ],

    # ============================================================ GRAM-0002 句子成分划分
    'GRAM-0002': [
        mcq('在 The boy in the blue coat is my brother. 中，in the blue coat 作什么成分？',
            {'A': '状语', 'B': '定语', 'C': '表语', 'D': '同位语'},
            'B',
            'in the blue coat 修饰名词 the boy，说明是「哪一个男孩」，'
            '属后置定语（介词短语作定语）。',
            {'A': '状语修饰动词或整句，而此处修饰的是名词 the boy。',
             'B': '正确。修饰 the boy，作后置定语。',
             'C': '表语在系动词之后，此处 is 的表语是 my brother。',
             'D': '同位语与被修饰词指同一对象，the boy 与 in the blue coat 不指同一对象。'},
            2, LEARN, common_wrong_answers=['A：看到介词短语就一律判为状语'],
            error_types=[G], estimated_time=45, tags=['后置定语', '介词短语']),

        mcq('在 Honestly, I do not like it. 中，Honestly 作什么成分？',
            {'A': '定语', 'B': '状语', 'C': '表语', 'D': '宾语'},
            'B',
            'Honestly 修饰整个句子，表示说话人的态度，属句子状语（评注性状语）。',
            {'A': '定语必须修饰名词，而这里没有它修饰的名词。',
             'B': '正确。修饰整句，作状语。',
             'C': '表语在系动词之后，此处没有系动词。',
             'D': '宾语在及物动词之后，位置不符。'},
            2, LEARN, common_wrong_answers=['A：误以为句首成分都是定语'],
            error_types=[G], estimated_time=40, tags=['状语', '评注性状语']),

        mcq('在 The news that he won the prize made us happy. 中，that 从句作什么成分？',
            {'A': '定语从句', 'B': '同位语从句', 'C': '宾语从句', 'D': '状语从句'},
            'B',
            'that 从句说明 the news 的具体内容（即「他获奖」这条消息本身），'
            '与 the news 是同位关系，故为同位语从句。'
            '判断关键：that 在从句中不充当任何成分，且从句 = 前面名词的内容。',
            {'A': '定语从句中的 that 要充当成分，且从句是对名词的限定而非内容说明。',
             'B': '正确。从句即 the news 的具体内容，属同位语从句。',
             'C': '宾语从句作动词的宾语，此处 that 从句不作 made 的宾语。',
             'D': '状语从句修饰整个主句，此处从句修饰名词。'},
            3, PRACTICE, common_wrong_answers=['A：看到 that 从句修饰名词就一律判为定语从句'],
            error_types=[G], estimated_time=55, tags=['同位语从句', '定语从句辨析']),

        fill('The man ____ (stand) over there is our new English teacher.',
             'standing',
             'standing over there 修饰名词 the man，是后置定语。'
             'the man 与 stand 是主动关系，故用现在分词。'
             '本句 is 是主句谓语；空处修饰 the man，且没有关系词引入另一个从句，也不是并列谓语，所以用非谓语 standing。若改为 The man who is standing over there ...，从句可另有谓语。',
             3, PRACTICE, secondary=['GRAM-0101'],
             common_wrong_answers=['stands：当前没有关系词或并列结构，不能在这个后置修饰位置直接加限定谓语'],
             error_types=[G], estimated_time=45, tags=['后置定语', '分词作定语']),

        mcq('在 Reading English aloud every morning helps a lot. 中，句子的主语是：',
            {'A': 'Reading', 'B': 'Reading English aloud every morning',
             'C': 'English', 'D': 'every morning'},
            'B',
            '动名词短语 Reading English aloud every morning 整体作主语，'
            '谓语是 helps。动名词作主语时，其宾语、状语都属于这个动名词短语的一部分。',
            {'A': 'Reading 只是动名词本身，宾语与状语同属主语范围。',
             'B': '正确。整个动名词短语作主语。',
             'C': 'English 只是 Reading 的宾语。',
             'D': 'every morning 是动名词短语中的时间状语。'},
            3, PRACTICE, common_wrong_answers=['A：只截取动名词本身，忽略其后的宾语与状语同属主语'],
            error_types=[G], estimated_time=50, tags=['动名词作主语', '成分划分']),

        mcq('在 Mr. Li, our English teacher, is from Beijing. 中，our English teacher 作什么成分？',
            {'A': '同位语', 'B': '定语', 'C': '表语', 'D': '状语'},
            'A',
            'our English teacher 与 Mr. Li 指同一个人，是对前者的身份解释，'
            '用逗号隔开，属同位语。',
            {'A': '正确。与 Mr. Li 指同一人，作同位语。',
             'B': '定语是从属性修饰，同位语是等同关系。',
             'C': '表语在系动词之后，此处 is 的表语是 from Beijing。',
             'D': '状语修饰动词或整句。'},
            3, REVIEW, common_wrong_answers=['B：不区分「修饰」与「等同」两种关系'],
            error_types=[G], estimated_time=45, tags=['同位语']),

        mcq('下列句子中【有语法错误】的一句是（判断后置定语与谓语）：',
            {'A': 'The girl standing there is my sister.',
             'B': 'The girl stands there is my sister.',
             'C': 'The girl who is standing there is my sister.',
             'D': 'The girl in red is my sister.'},
            'B',
            'B 的 stands 与 is 之间没有从属或并列结构，无法在当前结构中连用。'
            '可改为 The girl standing there is my sister.，或加入关系词写成 The girl who stands there is my sister.。'
            'C 中 who is standing 属定语从句，末尾 is 属主句；不同分句各有谓语是正确的。',
            {'A': '正确。standing 是非谓语作后置定语。',
             'B': '错误（本题答案）。后置定语误写成谓语。',
             'C': '正确。定语从句作后置定语。',
             'D': '正确。介词短语作后置定语。'},
            4, DIAGNOSTIC, common_wrong_answers=['B：把修饰名词的动作直接写成谓语'],
            error_types=[G], estimated_time=50, tags=['一句两谓语', '高频易错']),

        mcq('在 What he said made a difference. 中，What he said 作什么成分？',
            {'A': '主语从句，作主语', 'B': '定语从句', 'C': '状语', 'D': '宾语'},
            'A',
            'What he said 整体作句子的主语，谓语是 made，'
            '这是一个由 what 引导的主语从句。',
            {'A': '正确。整体作主语。',
             'B': '定语从句必须修饰前面的名词，此处前面没有名词。',
             'C': '状语修饰动词或整句，位置与功能均不符。',
             'D': '宾语在及物动词之后，而此处位于句首。'},
            4, EXAM_SIM, common_wrong_answers=['B：看到从句就判为定语从句，忽略它前面没有先行词'],
            error_types=[G], estimated_time=50, tags=['主语从句', '成分划分']),
    ],

    # ============================================================ GRAM-0003 并列句与并列连词
    'GRAM-0003': [
        mcq('Hurry up, ____ we will be late for the meeting.',
            {'A': 'and', 'B': 'or', 'C': 'but', 'D': 'so'},
            'B',
            '祈使句 + or + 陈述句 表「……否则……」。此处意为「快点，否则我们开会要迟到了」。',
            {'A': 'and 表顺承，会变成「快点，我们就会迟到」，语义相反。',
             'B': '正确。or 在祈使句后表「否则」。',
             'C': 'but 表转折，与句意不符。',
             'D': 'so 表结果，与句意不符。'},
            2, LEARN, common_wrong_answers=['A：把 or 只理解为「或者」，忽略其在祈使句后表「否则」'],
            error_types=[G, 'Logic'], estimated_time=40, tags=['or 表否则', '祈使句 + or']),

        mcq('He is young, ____ he knows a great deal.',
            {'A': 'and', 'B': 'or', 'C': 'but', 'D': 'so'},
            'C',
            '「年轻」与「懂得很多」形成对比，用转折连词 but。',
            {'A': 'and 表并列顺承，无法体现对比。',
             'B': 'or 表选择或「否则」，句意不通。',
             'C': '正确。but 表转折。',
             'D': 'so 表结果，逻辑不符。'},
            2, LEARN, common_wrong_answers=['A：只看「两个分句」就选 and，忽略语义上的转折'],
            error_types=[G, 'Logic'], estimated_time=35, tags=['but 转折']),

        mcq('Not only he but also I ____ interested in classical music.',
            {'A': 'is', 'B': 'am', 'C': 'are', 'D': 'be'},
            'B',
            'not only ... but also ... 连接两个主语时，谓语动词遵循「就近原则」，'
            '与最近的主语 I 保持一致，故用 am。',
            {'A': 'is 与 he 一致，但 he 不是最近的主语。',
             'B': '正确。就近原则，与 I 一致。',
             'C': 'are 与复数主语搭配，此处最近的主语是 I。',
             'D': 'be 不能单独作谓语。'},
            3, PRACTICE, common_wrong_answers=['C：把两个主语相加当作复数'],
            error_types=[G], estimated_time=45, tags=['就近原则', 'not only...but also']),

        mcq('____ Tom ____ his parents are going to the park this weekend.',
            {'A': 'Both; and', 'B': 'Either; or', 'C': 'Neither; nor', 'D': 'Not only; but also'},
            'A',
            'both ... and ... 连接两个主语时，谓语用复数。此处 are 是复数形式，'
            '只有 both ... and 符合。',
            {'A': '正确。both ... and 连接的主语视为复数。',
             'B': 'either ... or 遵循就近原则，此处最近的主语 parents 虽为复数，但语义为「二者之一」，与句意不符。',
             'C': 'neither ... nor 表「两者都不」，与句意矛盾。',
             'D': 'not only ... but also 遵循就近原则，需看最近的主语。'},
            3, PRACTICE, common_wrong_answers=['D：忽略谓语的复数形式 are，未用复数的 both ... and'],
            error_types=[G], estimated_time=50, tags=['both...and', '主谓一致']),

        fill('Either you or he ____ (be) going to attend the meeting.',
             'is',
             'either ... or ... 连接两个主语时遵循「就近原则」，'
             '与最近的主语 he 保持一致，故用 is。',
             3, PRACTICE, common_wrong_answers=['are：误把两个主语当作复数'],
             error_types=[G], estimated_time=45, tags=['就近原则', 'either...or']),

        mcq('Not only ____ he sing well, but also he dances beautifully.',
            {'A': 'does', 'B': 'do', 'C': 'did', 'D': '（不填）'},
            'A',
            'not only 置于句首时，其所在分句要部分倒装：把助动词提到主语之前。'
            '主语 he 是第三人称单数，故用 does。',
            {'A': '正确。not only 置句首需倒装，三单用 does。',
             'B': 'do 与第三人称单数主语不一致。',
             'C': 'did 表过去，与后面 dances 的现在时不一致。',
             'D': '不倒装则不符合 not only 置句首的语法要求。'},
            3, REVIEW, common_wrong_answers=['D：不知道 not only 置于句首需要倒装'],
            error_types=[G], estimated_time=50, tags=['倒装', 'not only 置句首']),

        mcq('下列句子中【有语法错误】的一句是（判断并列结构的对等性）：',
            {'A': 'She is beautiful and she is kind.',
             'B': 'She is beautiful and kind.',
             'C': 'She is beautiful and she kind.',
             'D': 'She is both beautiful and kind.'},
            'C',
            'C 中 and 连接的第二个分句 she kind 缺少系动词，不是完整的句子，'
            '破坏了并列结构的对等性。应改为 she is kind 或直接写成 She is beautiful and kind.',
            {'A': '正确。两个完整分句并列。',
             'B': '正确。and 连接两个对等的形容词。',
             'C': '错误（本题答案）。第二个分句缺谓语。',
             'D': '正确。both ... and 连接两个对等形容词。'},
            4, DIAGNOSTIC, common_wrong_answers=['B：认为省略 be 不合法，其实 B 是 and 连接对等形容词的正确用法'],
            error_types=[G], estimated_time=50, tags=['并列对等', '高频易错']),

        mcq('Not only I but also my brother ____ going to the concert tonight.',
            {'A': 'am', 'B': 'is', 'C': 'are', 'D': 'be'},
            'B',
            'not only ... but also 连接主语时遵循就近原则，'
            '与最近的主语 my brother（第三人称单数）一致，故用 is。',
            {'A': 'am 只与 I 搭配，而最近的主语是 my brother。',
             'B': '正确。就近原则。',
             'C': 'are 用于复数主语。',
             'D': 'be 不能单独作谓语。'},
            4, EXAM_SIM, common_wrong_answers=['C：把两个主语相加当作复数主语'],
            error_types=[G], estimated_time=45, tags=['就近原则', '主谓一致']),
    ],

    # ============================================================ GRAM-0301 冠词
    'GRAM-0301': [
        mcq('He is ____ honest boy, and everyone likes him.',
            {'A': 'a', 'B': 'an', 'C': 'the', 'D': '（不填）'},
            'B',
            'a/an 的选择取决于后一个词的【首音素】而非首字母。honest 的首音素是元音 /ɒ/，'
            'h 不发音，故用 an。',
            {'A': 'a 用于辅音音素前，honest 的首音素是元音。',
             'B': '正确。honest 的 h 不发音，首音素为元音，用 an。',
             'C': 'the 表特指，此处首次提到且为泛指。',
             'D': 'boy 是可数名词单数，必须有限定词。'},
            2, LEARN, common_wrong_answers=['A：只看字母 h 就判断为辅音，忽略了 h 不发音'],
            error_types=[G, 'Carelessness'], estimated_time=40, tags=['an + 元音音素', '高频易错']),

        mcq('____ sun rises in the east and sets in the west.',
            {'A': 'A', 'B': 'An', 'C': 'The', 'D': '（不填）'},
            'C',
            '世界上独一无二的事物前用定冠词 the，如 the sun、the moon、the earth。',
            {'A': 'A 表泛指，不适用于独一无二的事物。',
             'B': 'An 表泛指，不适用。',
             'C': '正确。独一无二的事物前用 the。',
             'D': 'sun 前必须有限定词。'},
            2, LEARN, common_wrong_answers=['D：忽略太阳是独一无二的事物，需要 the'],
            error_types=[G], estimated_time=35, tags=['独一无二', 'the']),

        mcq('He is ____ university student and studies very hard.',
            {'A': 'a', 'B': 'an', 'C': 'the', 'D': '（不填）'},
            'A',
            'university 的首音素是辅音 /j/（读作 /ˌjuːnɪˈvɜːsəti/），虽然首字母是元音字母 u，'
            '但仍用 a。这是「看发音不看字母」最典型的反例。',
            {'A': '正确。university 首音素为辅音 /j/，用 a。',
             'B': 'an 只用于元音音素前，此处不适用。',
             'C': 'the 表特指，此处为泛指。',
             'D': 'student 是可数名词单数，必须有限定词。'},
            3, PRACTICE, common_wrong_answers=['B：看到字母 u 就判断为元音，忽略了 /j/ 是辅音音素'],
            error_types=[G], estimated_time=45, tags=['a + 辅音音素', '高频易错']),

        fill('She can play ____ piano very well, and she also plays basketball well.',
             'the',
             '西洋乐器名称前用定冠词 the（play the piano），'
             '而球类运动前不加冠词（play basketball）。这是常考对比点。',
             3, PRACTICE, common_wrong_answers=['（不填）：受 play basketball 影响，误以为乐器前也不加冠词'],
             error_types=[G], estimated_time=45, tags=['乐器前用 the', '球类前不加']),

        mcq('I usually go to ____ school by ____ bike.',
            {'A': 'the; the', 'B': '（不填）;（不填）', 'C': 'a; a', 'D': 'the; a'},
            'B',
            'go to school（去上学）与 by bike（骑自行车）都是固定搭配，'
            '表示抽象的活动或交通方式，不加冠词。',
            {'A': 'the; the 不符合这两个固定搭配。',
             'B': '正确。均为固定搭配，不加冠词。',
             'C': 'a; a 不符合固定搭配。',
             'D': 'the; a 不符合固定搭配。'},
            3, PRACTICE, common_wrong_answers=['A：认为「去学校」要特指，忽略 go to school 是固定搭配'],
            error_types=[G], estimated_time=45, tags=['零冠词', '固定搭配']),

        mcq('This is ____ most interesting book that I have ever read.',
            {'A': 'a', 'B': 'an', 'C': 'the', 'D': '（不填）'},
            'C',
            '形容词最高级前用定冠词 the。此处 most interesting 是最高级，故用 the。',
            {'A': 'a 不能用于最高级前。',
             'B': 'an 不能用于最高级前。',
             'C': '正确。最高级前用 the。',
             'D': '最高级前必须加 the。'},
            3, REVIEW, common_wrong_answers=['D：漏掉最高级前的 the'],
            error_types=[G], estimated_time=40, tags=['最高级前用 the']),

        mcq('下列句子中【有语法错误】的一句是（判断 a 与 an 的选择）：',
            {'A': 'He is an honest man.',
             'B': 'He is a honest man.',
             'C': 'It took me an hour to finish the work.',
             'D': 'He is a useful person.'},
            'B',
            'honest 的 h 不发音，首音素是元音 /ɒ/，应用 an。'
            'B 只看字母就用了 a，属典型错误。',
            {'A': '正确。honest 首音素为元音。',
             'B': '错误（本题答案）。应用 an honest man。',
             'C': '正确。hour 的 h 不发音，用 an。',
             'D': '正确。useful 首音素为辅音 /j/，用 a。'},
            4, DIAGNOSTIC, common_wrong_answers=['D：看到字母 u 就怀疑 D 有错，其实 useful 用 a 完全正确'],
            error_types=[G, 'Carelessness'], estimated_time=50, tags=['a/an 音素判断', '高频易错']),

        mcq('There is ____ "u" in the word "us".',
            {'A': 'a', 'B': 'an', 'C': 'the', 'D': '（不填）'},
            'A',
            '字母 u 的读音是 /juː/，首音素为辅音 /j/，故用 a。'
            '对比：字母 s 读作 /es/，首音素为元音，则用 an。',
            {'A': '正确。u 读 /juː/，首音素为辅音。',
             'B': 'an 用于元音音素前，此处不适用。',
             'C': 'the 表特指，此处为泛指。',
             'D': '可数名词单数前必须有限定词。'},
            4, EXAM_SIM, common_wrong_answers=['B：看到字母 u 就选 an，忽略其实际读音'],
            error_types=[G], estimated_time=45, tags=['字母前的冠词', '音素判断']),
    ],

    # ============================================================ GRAM-0304 介词
    'GRAM-0304': [
        mcq('He is good ____ playing basketball.',
            {'A': 'at', 'B': 'in', 'C': 'for', 'D': 'with'},
            'A',
            'be good at 是固定搭配，意为「擅长」，at 后接名词或动名词。',
            {'A': '正确。be good at 为固定搭配。',
             'B': 'be good in 不成立。',
             'C': 'be good for 意为「对……有益」，与「擅长」不同。',
             'D': 'be good with 意为「善于应付（人/物）」，与此处语境不符。'},
            2, LEARN, common_wrong_answers=['C：把「对……有益」与「擅长」混淆'],
            error_types=[G], estimated_time=35, tags=['be good at', '固定搭配']),

        mcq('I am deeply interested ____ classical Chinese poetry.',
            {'A': 'on', 'B': 'in', 'C': 'at', 'D': 'for'},
            'B',
            'be interested in 是固定搭配，意为「对……感兴趣」。',
            {'A': 'be interested on 不成立。',
             'B': '正确。be interested in 为固定搭配。',
             'C': 'be interested at 不成立。',
             'D': 'be interested for 不成立。'},
            2, LEARN, common_wrong_answers=['A：按中文「对……感兴趣」逐字对应，误用 on'],
            error_types=[G], estimated_time=35, tags=['be interested in']),

        mcq('____ addition to English, he also studies French and German.',
            {'A': 'In', 'B': 'On', 'C': 'At', 'D': 'For'},
            'A',
            'in addition to 是固定短语，意为「除……之外（还）」。'
            '注意不能写成 in addition of。',
            {'A': '正确。in addition to 为固定短语。',
             'B': 'on addition to 不成立。',
             'C': 'at addition to 不成立。',
             'D': 'for addition to 不成立。'},
            3, PRACTICE, common_wrong_answers=['B：只记住 addition 的常用搭配而不确定介词'],
            error_types=[G], estimated_time=45, tags=['in addition to', '高频搭配']),

        fill('He finally succeeded ____ passing the driving test.',
             'in',
             'succeed in doing sth 是固定搭配，意为「成功做成某事」，in 后接动名词。',
             3, PRACTICE, common_wrong_answers=['on：succeed on 不成立；to：把 succeed 误当成接不定式的动词'],
             error_types=[G], estimated_time=45, tags=['succeed in']),

        mcq('下列句子中【有语法错误】的一句是（判断 to 是介词还是不定式符号）：',
            {'A': 'He is used to getting up early.',
             'B': 'He looks forward to seeing you again.',
             'C': 'He is looking forward to see you again.',
             'D': 'He devoted himself to helping others.'},
            'C',
            'look forward to 中的 to 是【介词】，后面必须接名词或动名词，'
            '应改为 looking forward to seeing you。A、B、D 中的 to 也都是介词，用法正确。',
            {'A': '正确。be used to doing，to 为介词。',
             'B': '正确。look forward to doing，to 为介词。',
             'C': '错误（本题答案）。to 后应接动名词。',
             'D': '正确。devote oneself to doing，to 为介词。'},
            3, PRACTICE, common_wrong_answers=['B：认为 B 与 C 结构相同，其实 B 用了动名词而 C 用了不定式'],
            error_types=[G], estimated_time=50, tags=['to 作介词', '高频易错']),

        mcq('The meeting will be held ____ the morning of May 1st.',
            {'A': 'in', 'B': 'on', 'C': 'at', 'D': 'for'},
            'B',
            '当 morning / afternoon / evening 被具体日期修饰时，用介词 on，'
            '即 on the morning of May 1st。单独的 in the morning 则用 in。',
            {'A': 'in the morning 用于泛指，被具体日期限定时应改用 on。',
             'B': '正确。具体某天的早上用 on。',
             'C': 'at 用于具体时刻（at 7:00），不用于早上。',
             'D': 'for 表持续，与时间点不符。'},
            3, REVIEW, common_wrong_answers=['A：只记住「早上用 in the morning」，忽略被具体日期限定时的变化'],
            error_types=[G], estimated_time=50, tags=['in/on/at', '高频易错']),

        mcq('下列句子中【有语法错误】的一句是（判断及物与不及物动词的介词使用）：',
            {'A': 'He arrived in Beijing yesterday.',
             'B': 'He arrived at the station at eight.',
             'C': 'He arrived Beijing yesterday.',
             'D': 'He got to the station at eight.'},
            'C',
            'arrive 是不及物动词，不能直接接宾语，必须借助介词：'
            '大地点用 arrive in，小地点用 arrive at。C 漏掉了介词。',
            {'A': '正确。arrive in + 大地点。',
             'B': '正确。arrive at + 小地点。',
             'C': '错误（本题答案）。arrive 后缺介词。',
             'D': '正确。get to 表到达。'},
            4, DIAGNOSTIC, common_wrong_answers=['C：把 arrive 当及物动词直接接地点'],
            error_types=[G], estimated_time=50, tags=['arrive in/at', '不及物动词']),

        fill('The terrible accident was due ____ careless driving.',
             'to',
             'due to 是固定短语，意为「由于」，表原因。'
             '注意区分 due to（多作表语或定语）与 because of（多作状语）。',
             4, EXAM_SIM, common_wrong_answers=['of：把 due to 与 because of 混淆'],
             error_types=[G], estimated_time=45, tags=['due to', '固定搭配']),
    ],

    # ============================================================ GRAM-0501 构词法
    'GRAM-0501': [
        mcq('His ____ at winning the first prize surprised us all.',
            {'A': 'achieve', 'B': 'achievement', 'C': 'achieving', 'D': 'achieved'},
            'B',
            '空格前是形容词性物主代词 His，后接名词，故须用名词形式 achievement。'
            '判断位置职能 → 定词性，是构词法的第一步。',
            {'A': 'achieve 是动词，不能作主语。',
             'B': '正确。形容词性物主代词后接名词。',
             'C': 'achieving 是动名词，虽可作主语，但与 His 搭配时应用名词 achievement 更贴切，且此处 His achieving 缺少宾语。',
             'D': 'achieved 是过去分词，不能作主语。'},
            2, LEARN, common_wrong_answers=['A：直接照抄括号里的动词原形'],
            error_types=[G], estimated_time=45, tags=['名词后缀 -ment', '位置定词性']),

        mcq('The film we saw last night was really ____.',
            {'A': 'interest', 'B': 'interested', 'C': 'interesting', 'D': 'interestingly'},
            'C',
            '系动词 was 后接形容词作表语。修饰物（film）用 -ing 形容词 interesting，'
            '表「令人感兴趣的」；-ed 形容词 interested 用于修饰人，表「感到感兴趣的」。',
            {'A': 'interest 是名词或动词，不能作表语形容词。',
             'B': 'interested 修饰人，而此处主语是物 the film。',
             'C': '正确。修饰物用 -ing 形容词。',
             'D': 'interestingly 是副词，不能作表语。'},
            2, LEARN, common_wrong_answers=['B：混淆 -ed 与 -ing 形容词的修饰对象'],
            error_types=[G, 'Misunderstanding'], estimated_time=45, tags=['-ed/-ing 形容词']),

        mcq('He speaks English ____, which impresses everyone.',
            {'A': 'fluent', 'B': 'fluency', 'C': 'fluently', 'D': 'fluence'},
            'C',
            '空格修饰动词 speaks，应用副词 fluently。'
            '判断口诀：修饰动词或整句用副词。',
            {'A': 'fluent 是形容词，不能修饰动词。',
             'B': 'fluency 是名词，不能修饰动词。',
             'C': '正确。修饰动词用副词。',
             'D': 'fluence 不是规范词形。'},
            3, PRACTICE, common_wrong_answers=['A：直接用形容词修饰动词'],
            error_types=[G], estimated_time=40, tags=['副词后缀 -ly', '修饰动词']),

        fill('It is ____ (possible) for a person to finish so much work in one day.',
             'impossible',
             '根据句意「一个人在一天内完成这么多工作是不可能的」，需要填 possible 的反义词。'
             'possible 以辅音字母 p 开头，反义前缀用 im-，故为 impossible。',
             3, PRACTICE, common_wrong_answers=['unpossible：反义前缀选择错误；inpossible：p 前应用 im-'],
             error_types=[G], estimated_time=50, tags=['反义前缀 im-', '高频易错']),

        mcq('____ eating habits such as skipping breakfast are bad for health.',
            {'A': 'Regular', 'B': 'Irregular', 'C': 'Regularly', 'D': 'Irregularly'},
            'B',
            '空格修饰名词 habits，应用形容词；根据句意「不规律的饮食习惯（如不吃早饭）对健康有害」，'
            '需要否定含义，故用 Irregular。regular 以 r 开头，反义前缀用 ir-。',
            {'A': 'Regular 表「规律的」，与「不吃早饭」的负面语境矛盾。',
             'B': '正确。形容词 + 否定前缀 ir-。',
             'C': 'Regularly 是副词，不能修饰名词 habits。',
             'D': 'Irregularly 是副词，不能修饰名词。'},
            3, PRACTICE, common_wrong_answers=['A：只注意词性，忽略了句意需要否定含义'],
            error_types=[G, 'Logic'], estimated_time=50, tags=['反义前缀 ir-', '句意判断']),

        mcq('The rapid ____ of the small town has attracted many investors.',
            {'A': 'develop', 'B': 'developing', 'C': 'development', 'D': 'developed'},
            'C',
            '空格前有形容词 rapid 和定冠词 The，后接名词，故用名词 development。'
            '动词 develop 加后缀 -ment 构成名词。',
            {'A': 'develop 是动词，不能作主语。',
             'B': 'developing 是现在分词或动名词，与 The rapid 搭配不当。',
             'C': '正确。形容词 + 名词，-ment 构成名词。',
             'D': 'developed 是过去分词，不能作主语。'},
            3, REVIEW, common_wrong_answers=['B：看到 -ing 就选，忽略空格前已有形容词 rapid'],
            error_types=[G], estimated_time=45, tags=['名词后缀 -ment']),

        mcq('下列句子中【有语法错误】的一句是（判断形容词与副词的使用）：',
            {'A': 'He is a careful driver.',
             'B': 'He drives carefully.',
             'C': 'He drives careful.',
             'D': 'He is careful when driving.'},
            'C',
            'C 中用形容词 careful 修饰动词 drives，属词性误用。'
            '修饰动词必须用副词，应改为 He drives carefully.',
            {'A': '正确。形容词 careful 修饰名词 driver。',
             'B': '正确。副词 carefully 修饰动词 drives。',
             'C': '错误（本题答案）。形容词不能修饰动词。',
             'D': '正确。系动词 is 后接形容词 careful。'},
            4, DIAGNOSTIC, common_wrong_answers=['B：觉得 carefully 与 careful 可互换'],
            error_types=[G], estimated_time=45, tags=['形容词/副词误用', '高频易错']),

        fill('His ____ (fail) in the important exam made him realize the value of hard work.',
             'failure',
             '空格前是形容词性物主代词 His，后接名词作主语。'
             '动词 fail 的名词形式是 failure（不是 failment）。',
             4, EXAM_SIM, common_wrong_answers=['failment：凭 -ment 后缀类推，忽略了 failure 是不规则名词形式'],
             error_types=[G], estimated_time=50, tags=['名词派生', '不规则词形']),
    ],

    # ============================================================ GRAM-0013 主谓一致（Batch 2）
    'GRAM-0013': [
        mcq('The number of students in our school ____ growing year by year.',
            {'A': 'is', 'B': 'are', 'C': 'were', 'D': 'have been'},
            'A',
            'the number of + 复数名词的中心词是 number（数量），谓语用单数；'
            'a number of 才表示「许多」，谓语用复数。',
            {'A': '正确。the number of 作主语时谓语用单数。',
             'B': 'are 误把 students 当作中心词。',
             'C': 'were 与现在语境 growing 矛盾。',
             'D': 'have been 是复数形式，且与 growing 搭配不当。'},
            2, PRACTICE, common_wrong_answers=['B：看到 students 是复数就选 are，忽略真正主语是 the number'],
            error_types=[G], estimated_time=40, tags=['the number of', '主谓一致']),

        mcq('Neither the students nor the teacher ____ told about the change of the timetable.',
            {'A': 'were', 'B': 'was', 'C': 'have been', 'D': 'are'},
            'B',
            'neither ... nor ... 连接主语时遵循就近原则，谓语与最近的主语 the teacher（单数）一致，'
            '且是被动关系（被告知），用 was told。',
            {'A': 'were 与就近的 the teacher 不一致。',
             'B': '正确。就近原则 + 被动 was told。',
             'C': 'have been 是复数，未遵循就近原则。',
             'D': 'are 是复数且无被动。'},
            3, PRACTICE, common_wrong_answers=['A：按靠前的 the students 判断，忘记就近原则看最近的主语'],
            error_types=[G], estimated_time=45, tags=['就近原则', 'neither...nor']),

        fill('Everyone in my class ____ (have) passed the driving test.',
             'has',
             'everyone / everybody 是单数不定代词，谓语用第三人称单数，'
             '故用 has。',
             2, PRACTICE, common_wrong_answers=['have：把 everyone 当复数处理'],
             error_types=[G], estimated_time=35, tags=['不定代词', '单数谓语']),

        mcq('There ____ a dictionary and two notebooks on the desk.',
            {'A': 'is', 'B': 'are', 'C': 'were', 'D': 'have'},
            'A',
            'there be 句型遵循就近原则，谓语与最近的名词 a dictionary（单数）一致，'
            '用 is；be 动词的形式不受后面并列名词影响。',
            {'A': '正确。就近的 a dictionary 是单数。',
             'B': 'are 受了 two notebooks 的影响，未遵循就近原则。',
             'C': 'were 是过去形式，与语境不符。',
             'D': 'there be 句型不能用 have。'},
            2, REVIEW, common_wrong_answers=['B：按「全部并列主语」判断复数'],
            error_types=[G], estimated_time=35, tags=['there be', '就近原则']),

        mcq('下列句子中【有语法错误】的一句是（判断集合名词与倒装主语）：',
            {'A': 'Ten years is a long time to wait.',
             'B': 'The police is searching the building at the moment.',
             'C': 'Between the two houses stands a tall pine tree.',
             'D': 'Not only his parents but also Tom himself enjoys the music.'},
            'B',
            'police 是集合名词，本身表示复数概念，谓语用复数，'
            'B 应改为 The police are searching the building at the moment.',
            {'A': '正确。时间、金钱、距离作整体看待时谓语用单数。',
             'B': '错误（本题答案）。police 表复数概念，应用 are searching。',
             'C': '正确。倒装句真正主语 a tall pine tree 是单数。',
             'D': '正确。not only ... but also 遵循就近原则，就近的 Tom 是单数。'},
            4, DIAGNOSTIC, common_wrong_answers=['B：以为 police 像 people 一样可单可复'],
            error_types=[G], estimated_time=50, tags=['集合名词', '高频易错']),

        mcq('The population of this city ____ increased by about ten percent in the past five years.',
            {'A': 'has', 'B': 'have', 'C': 'had', 'D': 'is'},
            'A',
            'the population of ... 的中心词是 population（单数），谓语用第三人称单数；'
            'in the past five years 是现在完成时的标志。',
            {'A': '正确。population 单数 + 现在完成时。',
             'B': 'have 误把修饰语 of this city 里的名词当主语。',
             'C': 'had 是过去完成时，与 in the past five years 矛盾。',
             'D': 'is 后不能接过去分词 increased 构成完成含义。'},
            3, ASSESSMENT, common_wrong_answers=['B：看到 city 后的 of 短语就选复数'],
            error_types=[G], estimated_time=45, tags=['population', '现在完成时']),
    ],
}
