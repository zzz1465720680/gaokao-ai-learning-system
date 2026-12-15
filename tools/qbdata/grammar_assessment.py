# -*- coding: utf-8 -*-
"""
qbdata/grammar_assessment.py — 退出检测题（Batch 4）

用途：为 Day 9–18 已绑定的 31 个语法知识点各补 1 道总结性测评题（purpose = ASSESSMENT），
      使每个任务都能在「家族与材料曝光隔离」下取到 2 道独立的测评题，组装出退出检测。

2026-10-02：GRAM-0006 的原补题已调整为指定表达目的的基础练习，不再充当退出检测；该点独立检测缺口另列。

规范：
  - 每题与同知识点的练习题题干不同，考查点可区分；
  - 难度 3–4，按高考标准题口径；
  - 解析四要素齐全（为什么对 / 考查点 / 干扰项为什么错 / 常见陷阱）；
  - 家族标记由 build_qb 统一赋为 <KID>-EXIT-<序号>，与练习题家族分开。
"""
from _common import (mcq, ASSESSMENT, PRACTICE)

G = 'Grammar'

QUESTIONS = {

    # ============================================================ 句型 / 成分 / 并列
    'GRAM-0001': [
        mcq('"The news made us happy." 属于五种基本句型中的哪一种？',
            {'A': '主 + 谓', 'B': '主 + 谓 + 宾', 'C': '主 + 谓 + 宾 + 宾补', 'D': '主 + 系 + 表'},
            'C',
            'made 后接宾语 us 和宾语补足语 happy，happy 补充说明 us 的状态，'
            '所以是「主 + 谓 + 宾 + 宾补」。',
            {'A': '句子有宾语 us，不是只有主谓。',
             'B': '缺了说明宾语的 happy，宾补是必需成分。',
             'C': '正确。us 是宾语，happy 是宾语补足语。',
             'D': 'made 是实义动词，不是系动词，happy 不是表语。'},
            3, ASSESSMENT, common_wrong_answers=['B：把宾补当成了可有可无的修饰语'],
            error_types=[G], estimated_time=45, tags=['五种基本句型', '宾补']),
    ],

    'GRAM-0002': [
        mcq('在 "The old man walked slowly along the river." 中，slowly 作什么成分？',
            {'A': '状语', 'B': '定语', 'C': '宾语', 'D': '表语'},
            'A',
            'slowly 修饰谓语动词 walked，说明「怎么走」，作状语；'
            '定语修饰名词，宾语是动作的承受者，表语跟在系动词后，均不符合。',
            {'A': '正确。修饰动词的成分是状语。',
             'B': '定语修饰名词，slowly 修饰的是动词 walked。',
             'C': '宾语是动作承受者，walked 后没有宾语。',
             'D': '表语跟在系动词后，walked 是实义动词。'},
            3, ASSESSMENT, common_wrong_answers=['A：看到 -ly 后的位置就误判为定语'],
            error_types=[G], estimated_time=45, tags=['句子成分', '状语']),
    ],

    'GRAM-0003': [
        mcq('Hurry up, ____ we will miss the train.',
            {'A': 'or', 'B': 'and', 'C': 'but', 'D': 'so'},
            'A',
            '「祈使句 + and/or + 陈述句」结构中，or 表「否则」，'
            '句意为「快点，否则我们会赶不上火车」。',
            {'A': '正确。or 表「否则」。',
             'B': 'and 表「那么」，句意会变成「快点就能赶上」。',
             'C': 'but 表转折，与祈使句结构不搭配。',
             'D': 'so 表结果，不能连接祈使句与陈述句的这一固定结构。'},
            3, ASSESSMENT, common_wrong_answers=['A：把「否则」的警示语气读成了顺承'],
            error_types=[G], estimated_time=40, tags=['祈使句 + or', '并列连词']),
    ],

    # ============================================================ 时态 / 语态
    'GRAM-0004': [
        mcq('说话人回顾从高中毕业到现在的情况：We ____ each other since we graduated from high school.',
            {'A': 'did not see', 'B': 'do not see', 'C': 'have not seen', 'D': 'had not seen'},
            'C',
            '本题明确以现在为参照，主句 have not seen 回看从毕业至今未见面的情况；'
            'since 从句中的 graduated 用一般过去时说明已发生的起点事件，这是正确用法。',
            {'A': 'did not see 叙述已结束的过去；本题指定从毕业回看到现在，用 have not seen 更符合表达目标。',
             'B': 'do not see 是一般现在时，不能表达「至今没见过」。',
             'C': '正确。主句以现在为参照回看，since 从句用过去时交代起点。',
             'D': 'had not seen 的参照点是过去，与「到现在为止」矛盾。'},
            3, ASSESSMENT, common_wrong_answers=['A：把 since 从句的过去时误当成主句也该用过去时'],
            error_types=[G], estimated_time=45, tags=['since', '现在完成时']),
    ],

    'GRAM-0005': [
        mcq('He usually ____ to work by bus, but yesterday he ____ a taxi.',
            {'A': 'goes; took', 'B': 'went; takes', 'C': 'goes; takes', 'D': 'went; took'},
            'A',
            'usually 表习惯，用一般现在时 goes（主语 He 三单）；'
            'yesterday 表过去的一次行为，用一般过去时 took。',
            {'A': '正确。习惯用一般现在时，具体过去事件用一般过去时。',
             'B': '两个时态都放反了。',
             'C': 'yesterday 要求过去时，不能与 takes 搭配。',
             'D': 'usually 表习惯，不能用 went。'},
            3, ASSESSMENT, common_wrong_answers=['C：忽略 yesterday 对时态的限定'],
            error_types=[G], estimated_time=45, tags=['一般现在时', '一般过去时', '对比']),
    ],

    'GRAM-0006': [
        mcq("本题要明确描写“昨晚九点，作业活动当时正在进行中”的画面。选择符合这个表达目的的形式：\nAt nine o'clock last night, I ____ my homework in my room.",
            {'A': 'did', 'B': 'have done', 'C': 'was doing', 'D': 'would do'},
            'C',
            '题目明确要求呈现昨晚九点正在进行的过程，因此用 was/were + 动词-ing；主语 I 配 was，答案是 was doing。过去时间点给出观察位置，“过程正在进行”由题目表达目的补足。不能把 at nine 当成排除一切一般过去时表达的开关。',
            {'A': 'did 叙述过去事件，不突出本题明确要求的进行中画面；一般过去时本身并非不能搭配 at nine。', 'B': 'have done 是现在完成时，不能按本题这种用法直接与限定同一事件的 last night 搭配。', 'C': 'was doing 把镜头放在过去时点正在进行的活动，符合本题要求。', 'D': 'would do 可表示从过去看将来，也可在明确过去背景中表达重复行为等；这都不是本题要求的过去时点进行画面。不要把过去将来和过去习惯混成同一种含义。'},
            3, PRACTICE, common_wrong_answers=['A：读到了过去时间，却未采用题目明确要求的进行中视角；也应避免反过来把所有过去时间点都机械配进行时。'],
            error_types=[G], estimated_time=45, tags=['过去进行时', '时间点']),
    ],

    'GRAM-0007': [
        mcq('— Have you ever been to Xi\'an?\n— Yes. I ____ there twice with my parents.',
            {'A': 'went', 'B': 'have been', 'C': 'had been', 'D': 'was going'},
            'B',
            'twice 表示截至现在的经历次数，回答与 Have you ever 呼应，'
            '用现在完成时 have been。',
            {'A': 'went 与「至今去过两次」的经历含义不符。',
             'B': '正确。经历次数用现在完成时。',
             'C': 'had been 的参照点是过去。',
             'D': 'was going 表过去正在进行，与经历无关。'},
            3, ASSESSMENT, common_wrong_answers=['A：忽略问句的现在完成时与 twice 的经历含义'],
            error_types=[G], estimated_time=40, tags=['现在完成时', '经历']),
    ],

    'GRAM-0008': [
        mcq('By the time the police arrived, the thief ____ through the back window.',
            {'A': 'escapes', 'B': 'has escaped', 'C': 'had escaped', 'D': 'was escaping'},
            'C',
            'by the time + 过去时提供过去的参照点，「逃跑」发生在警察到达之前，'
            '属「过去的过去」，用过去完成时 had escaped。',
            {'A': 'escapes 与过去语境矛盾。',
             'B': 'has escaped 的参照点是现在。',
             'C': '正确。过去的过去用过去完成时。',
             'D': 'was escaping 表当时正在进行，与「已经逃走」矛盾。'},
            3, ASSESSMENT, common_wrong_answers=['D：把「逃走」误读为正在发生'],
            error_types=[G], estimated_time=45, tags=['过去完成时', 'by the time']),
    ],

    'GRAM-0010': [
        mcq('Look at those black clouds — it ____ soon.',
            {'A': 'rains', 'B': 'rained', 'C': 'is going to rain', 'D': 'has rained'},
            'C',
            '有明确迹象（乌云）表明即将发生，用 be going to do 表推测性的将来；'
            'Look at 提示当前场景，不能用过去时或完成时。',
            {'A': 'rains 表习惯或真理，无法表达「马上要下」。',
             'B': 'rained 与 Look at 的现在场景矛盾。',
             'C': '正确。迹象 + 即将发生 → be going to。',
             'D': 'has rained 表已完成，与「即将」矛盾。'},
            3, ASSESSMENT, common_wrong_answers=['A：忽略 Look at 提供的现在迹象'],
            error_types=[G], estimated_time=45, tags=['时态混合判断', 'be going to']),
    ],

    'GRAM-0011': [
        mcq('The classroom ____ every day by the students on duty.',
            {'A': 'is cleaned', 'B': 'cleans', 'C': 'cleaned', 'D': 'is cleaning'},
            'A',
            'classroom 与 clean 是被动关系（教室被打扫），every day 表经常性动作，'
            '用一般现在时的被动语态 is cleaned。',
            {'A': '正确。一般现在时被动 is done。',
             'B': 'cleans 是主动形式，成了「教室打扫别人」。',
             'C': 'cleaned 缺 be 动词，不能作被动谓语。',
             'D': 'is cleaning 是主动进行，语态错误。'},
            3, ASSESSMENT, common_wrong_answers=['A：忽略主语 classroom 是被打扫的对象'],
            error_types=[G], estimated_time=40, tags=['被动语态', '一般现在时']),
    ],

    'GRAM-0012': [
        mcq('The work ____ before Friday, or we will miss the deadline.',
            {'A': 'must finish', 'B': 'must be finished', 'C': 'must have finished', 'D': 'finishes'},
            'B',
            'work 与 finish 是被动关系（工作被完成），情态动词后用 be done，'
            '即 must be finished。',
            {'A': 'must finish 是主动形式，成了「工作完成别人」。',
             'B': '正确。情态被动 must be done。',
             'C': 'must have finished 表对过去的推测，且是主动。',
             'D': 'finishes 是主动谓语，语态与时态均不符。'},
            3, ASSESSMENT, common_wrong_answers=['A：只看情态动词就选主动形式'],
            error_types=[G], estimated_time=45, tags=['情态被动', 'must be done']),
    ],

    'GRAM-0013': [
        mcq('Each of the students ____ a different topic for the report.',
            {'A': 'have chosen', 'B': 'has chosen', 'C': 'are choosing', 'D': 'choose'},
            'B',
            'each of + 复数名词作主语时，中心词是 each（每一个），谓语用单数，'
            '故用 has chosen。',
            {'A': 'have chosen 与单数主语不一致。',
             'B': '正确。each of 作主语用单数谓语。',
             'C': 'are choosing 是复数谓语，且时态不合语境。',
             'D': 'choose 是复数形式，主谓不一致。'},
            3, ASSESSMENT, common_wrong_answers=['A：看到 students 是复数就选复数谓语'],
            error_types=[G], estimated_time=45, tags=['主谓一致', 'each of']),
    ],

    # ============================================================ 非谓语
    'GRAM-0101': [
        mcq('____ from the top of the hill, the town looks like a beautiful garden.',
            {'A': 'Seeing', 'B': 'Seen', 'C': 'To see', 'D': 'See'},
            'B',
            'the town 与 see 是被动关系（小镇被看），用过去分词 Seen 作状语；'
            '分词逻辑主语必须与主句主语 the town 一致。',
            {'A': 'Seeing 表主动，小镇不会主动看。',
             'B': '正确。被动关系用过去分词作状语。',
             'C': 'To see 表目的，句意不通。',
             'D': 'See 是谓语形式，构成「一句两谓语」。'},
            3, ASSESSMENT, common_wrong_answers=['A：没有判断 town 与 see 的主动被动关系'],
            error_types=[G], estimated_time=45, tags=['非谓语总览', '分词作状语']),
    ],

    'GRAM-0102': [
        mcq('It is a great honour ____ here today as your speaker.',
            {'A': 'invite', 'B': 'inviting', 'C': 'to be invited', 'D': 'invited'},
            'C',
            'It 是形式主语，真正主语是不定式；「我」是被邀请的一方，'
            '所以用被动式 to be invited。',
            {'A': 'invite 是原形，不能作真正主语。',
             'B': 'inviting 不能作该句型的真正主语。',
             'C': '正确。形式主语 it + 不定式被动 to be invited。',
             'D': 'invited 是过去式/分词，不能作主语。'},
            4, ASSESSMENT, common_wrong_answers=['A：忽略形式主语 it 后需要不定式，也漏掉被动'],
            error_types=[G], estimated_time=45, tags=['形式主语 it', '不定式被动']),
    ],

    'GRAM-0103': [
        mcq('She pretended ____ nothing about the change of the plan.',
            {'A': 'know', 'B': 'knowing', 'C': 'to know', 'D': 'knew'},
            'C',
            'pretend 只能接不定式作宾语（pretend to do），'
            '表示「假装不知道」。',
            {'A': 'know 是原形，不能作 pretend 的宾语。',
             'B': 'pretend 后不接动名词。',
             'C': '正确。pretend to do 固定搭配。',
             'D': 'knew 是过去式，不能作宾语。'},
            3, ASSESSMENT, common_wrong_answers=['B：把 pretend 与 admit/deny（接 doing）混淆'],
            error_types=[G], estimated_time=40, tags=['pretend to do', '不定式作宾语']),
    ],

    'GRAM-0105': [
        mcq('He got up early ____ the first bus to the airport.',
            {'A': 'to catch', 'B': 'catching', 'C': 'caught', 'D': 'catch'},
            'A',
            '早起的目的是赶上头班车，不定式作目的状语；'
            'catch 与主语 he 是主动关系，且表目的，用 to catch。',
            {'A': '正确。不定式作目的状语。',
             'B': 'catching 表伴随，无法表达目的。',
             'C': 'caught 是谓语形式，句中已有谓语 got up。',
             'D': 'catch 是原形，不能作状语。'},
            3, ASSESSMENT, common_wrong_answers=['A：忽略「早起」与「赶车」的目的关系'],
            error_types=[G], estimated_time=40, tags=['不定式作目的状语']),
    ],

    'GRAM-0106': [
        mcq('He avoided ____ the same mistake in the final exam.',
            {'A': 'to make', 'B': 'making', 'C': 'make', 'D': 'made'},
            'B',
            'avoid 只能接动名词作宾语（avoid doing），表示「避免做某事」。',
            {'A': 'avoid 后不接不定式。',
             'B': '正确。avoid doing 固定搭配。',
             'C': 'make 是原形，不能作宾语。',
             'D': 'made 是过去式，不能作宾语。'},
            3, ASSESSMENT, common_wrong_answers=['A：把 avoid 与 decide/hope（接 to do）混淆'],
            error_types=[G], estimated_time=40, tags=['avoid doing', '动名词作宾语']),
    ],

    'GRAM-0107': [
        mcq('I clearly remember ____ the door before I left the flat.',
            {'A': 'to lock', 'B': 'locking', 'C': 'lock', 'D': 'locked'},
            'B',
            'remember doing 表示「记得做过（已做）」；remember to do 表示「记得去做（未做）」。'
            '「离开公寓前锁了门」已经发生，用 locking。',
            {'A': 'remember to lock 意为「记得去锁门」，与「已经锁过」矛盾。',
             'B': '正确。动作已发生，用动名词。',
             'C': 'lock 是原形，不能作宾语。',
             'D': 'locked 是过去式/分词，不能作宾语。'},
            3, ASSESSMENT, common_wrong_answers=['A：没有区分动作是已做还是未做'],
            error_types=[G], estimated_time=40, tags=['remember doing', '意义差异']),
    ],

    'GRAM-0108': [
        mcq('Do you know the woman ____ a red umbrella by the gate?',
            {'A': 'carries', 'B': 'carried', 'C': 'carrying', 'D': 'to carry'},
            'C',
            'woman 与 carry 是主动关系（她拿着伞），现在分词短语 carrying a red umbrella '
            '作后置定语，相当于 who is carrying a red umbrella。',
            {'A': 'carries 是谓语形式，句中已有谓语 know。',
             'B': 'carried 表被动或完成，与主动关系不符。',
             'C': '正确。主动关系用现在分词作后置定语。',
             'D': 'to carry 表将来或目的，不能作定语。'},
            3, ASSESSMENT, common_wrong_answers=['A：没有发现句中已有谓语'],
            error_types=[G], estimated_time=45, tags=['现在分词作定语', '后置定语']),
    ],

    'GRAM-0109': [
        mcq('The letters ____ by hand were kept in a wooden box.',
            {'A': 'writing', 'B': 'written', 'C': 'wrote', 'D': 'were written'},
            'B',
            'letters 与 write 是被动关系（信被手写），过去分词短语 written by hand '
            '作后置定语，句中谓语是 were kept。',
            {'A': 'writing 表主动，信不会自己写自己。',
             'B': '正确。被动关系用过去分词作后置定语。',
             'C': 'wrote 是主动过去式，语态错误。',
             'D': 'were written 是谓语形式，句中已有谓语 were kept。'},
            3, ASSESSMENT, common_wrong_answers=['D：没有发现句中已有谓语 were kept'],
            error_types=[G], estimated_time=45, tags=['过去分词作定语', '后置定语']),
    ],

    'GRAM-0110': [
        mcq('____ the instructions carefully, the students started the experiment.',
            {'A': 'Read', 'B': 'Reading', 'C': 'To read', 'D': 'Reads'},
            'B',
            'students 与 read 是主动关系（学生读说明），且「读」先于「开始实验」，'
            '用现在分词 Reading 作时间状语。',
            {'A': 'Read 是谓语形式，构成「一句两谓语」。',
             'B': '正确。主动关系用现在分词作状语。',
             'C': 'To read 表目的，与先读后做的先后关系不符。',
             'D': 'Reads 是谓语形式，且主谓不一致。'},
            3, ASSESSMENT, common_wrong_answers=['A：没有判断 she 与 hear 的主动被动关系'],
            error_types=[G], estimated_time=40, tags=['现在分词作状语']),
    ],

    'GRAM-0111': [
        mcq('____ by the teacher, he corrected his mistake at once.',
            {'A': 'Praising', 'B': 'Praised', 'C': 'To praise', 'D': 'Praise'},
            'B',
            'he 与 praise 是被动关系（他被老师表扬），用过去分词 Praised 作状语。',
            {'A': 'Praising 表主动，他不能主动表扬自己。',
             'B': '正确。被动关系用过去分词作状语。',
             'C': 'To praise 表目的，句意不通。',
             'D': 'Praise 是谓语形式，构成「一句两谓语」。'},
            3, ASSESSMENT, common_wrong_answers=['A：忽略 he 是被表扬的一方'],
            error_types=[G], estimated_time=40, tags=['过去分词作状语']),
    ],

    'GRAM-0112': [
        mcq('The meeting ____ tomorrow is about the new library.',
            {'A': 'holding', 'B': 'held', 'C': 'to be held', 'D': 'holds'},
            'C',
            '按三步流程：① 句中已有谓语 is → 该空为非谓语；② meeting 与 hold 是被动关系'
            '（会议被召开）；③ tomorrow 表将来 → 用不定式，故填 to be held。',
            {'A': 'holding 表主动，会议不能主动召开。',
             'B': 'held 表被动但已完成，与 tomorrow 的将来含义矛盾。',
             'C': '正确。被动 + 将来 → to be done。',
             'D': 'holds 是谓语形式，构成「一句两谓语」。'},
            4, ASSESSMENT, common_wrong_answers=['B：只判断了被动，漏掉第三步的将来含义'],
            error_types=[G], estimated_time=50, tags=['非谓语三选一流程', '不定式被动']),
    ],

    'GRAM-0113': [
        mcq('下列句子中【有语法错误】的一句是（判断分词悬垂与语态）：',
            {'A': 'Seeing from the moon, the earth looks blue.',
             'B': 'Seen from the moon, the earth looks blue.',
             'C': 'Having seen the film twice, he wrote a review.',
             'D': 'The film seen by millions of people is a great success.'},
            'A',
            'A 中分词 seeing 的逻辑主语应是 the earth（地球看），但地球不会「看」，'
            '属语态错误与悬垂：应改为 Seen from the moon。',
            {'A': '错误（本题答案）。主动形式与逻辑主语不匹配，应改用 Seen。',
             'B': '正确。the earth 与 see 是被动关系。',
             'C': '正确。he 与 see 是主动关系，先看后写用 having done。',
             'D': '正确。过去分词短语作后置定语，film 与 see 是被动关系。'},
            4, ASSESSMENT, common_wrong_answers=['A：只看到句首分词就认为形式正确，没有核对逻辑主语'],
            error_types=[G], estimated_time=50, tags=['非谓语高频错误', '悬垂']),
    ],

    'GRAM-0114': [
        mcq('____ the whole process gave the students a clear picture of how a law is made.',
            {'A': 'They watching', 'B': 'Their watching', 'C': 'Them watching', 'D': 'They watch'},
            'B',
            '动名词复合结构作主语：物主代词 Their + watching，中心词是动名词 watching，'
            '谓语 gave 用单数；书面语规范用所有格。',
            {'A': 'They 是主格，不能直接修饰动名词。',
             'B': '正确。Their watching 构成复合结构作主语。',
             'C': 'Them 是宾格，书面语规范用所有格 Their。',
             'D': 'They watch 是完整分句，与后面的 gave 构成「一句两谓语」。'},
            4, ASSESSMENT, common_wrong_answers=['C：口语形式，考试规范为所有格'],
            error_types=[G], estimated_time=45, tags=['动名词复合结构', '物主代词']),
    ],

    # ============================================================ 从句
    'GRAM-0201': [
        mcq('Anyone ____ breaks the traffic rule will be punished.',
            {'A': 'which', 'B': 'who', 'C': 'whom', 'D': 'what'},
            'B',
            '先行词 anyone 指人，关系词在从句中作主语（breaks 的主语），'
            '用主格 who。',
            {'A': 'which 指物。',
             'B': '正确。指人且在从句中作主语用 who。',
             'C': 'whom 是宾格，不能作从句主语。',
             'D': 'what 不能引导定语从句。'},
            3, ASSESSMENT, common_wrong_answers=['C：只记住「指人用 who/whom」，没有看从句缺主语还是宾语'],
            error_types=[G], estimated_time=40, tags=['关系代词', '定语从句']),
    ],

    'GRAM-0202': [
        mcq('We visited the factory ____ my father once worked for twenty years.',
            {'A': 'where', 'B': 'which', 'C': 'that', 'D': 'when'},
            'A',
            '从句 my father once worked 成分完整，缺地点状语（worked in the factory），'
            '用关系副词 where（= in which）。',
            {'A': '正确。缺地点状语用 where。',
             'B': 'which 在从句中作主语或宾语，此处不缺这两个成分。',
             'C': 'that 不能作状语。',
             'D': 'when 的先行词应是时间。'},
            3, ASSESSMENT, common_wrong_answers=['C：看到先行词是名词就选 that'],
            error_types=[G], estimated_time=45, tags=['关系副词 where']),
    ],

    'GRAM-0203': [
        mcq('____ he said at the meeting surprised everyone present.',
            {'A': 'That', 'B': 'What', 'C': 'Which', 'D': 'Whether'},
            'B',
            '主语从句中 said 缺宾语，用 what 充当从句的宾语（= the thing that）；'
            'that 只起连接作用、不充当成分，此处会造成 said 缺宾语。',
            {'A': 'that 不在从句中充当成分，said 会缺宾语。',
             'B': '正确。what 在从句中作 said 的宾语。',
             'C': 'which 表「哪一个」，句意不通。',
             'D': 'whether 表「是否」，与句意不符。'},
            4, ASSESSMENT, common_wrong_answers=['A：只记住「主语从句用 that」，没有检查从句是否缺成分'],
            error_types=[G], estimated_time=45, tags=['名词性从句', 'that vs what']),
    ],

    'GRAM-0204': [
        mcq('I have not decided ____ to accept the offer or look for another job.',
            {'A': 'whether', 'B': 'if', 'C': 'that', 'D': 'what'},
            'A',
            'whether to do 是固定结构（不定式前只能用 whether），'
            '且句中出现 or 引导的两种选择。',
            {'A': '正确。whether to do 固定结构。',
             'B': 'if 不能接不定式。',
             'C': 'that 不能接不定式。',
             'D': 'what to do 虽合法，但此处是「接受还是另找」的二选一，用 whether。'},
            3, ASSESSMENT, common_wrong_answers=['A：把宾语从句里的 if 直接搬到不定式前'],
            error_types=[G], estimated_time=45, tags=['whether to do']),
    ],

    'GRAM-0205': [
        mcq('We will start the meeting as soon as everyone ____.',
            {'A': 'arrives', 'B': 'will arrive', 'C': 'arrived', 'D': 'has arrived'},
            'A',
            '时间状语从句遵循「主将从现」：主句用一般将来时，从句用一般现在时，'
            '故填 arrives。',
            {'A': '正确。主将从现。',
             'B': '从句不能用 will。',
             'C': 'arrived 与将来的会议矛盾。',
             'D': 'has arrived 强调完成，与「一到就开会」的即时含义不符。'},
            3, ASSESSMENT, common_wrong_answers=['B：认为「将来」就必须在从句里也用 will'],
            error_types=[G], estimated_time=40, tags=['主将从现', '时间状语从句']),
    ],

    'GRAM-0206': [
        mcq('____ tired he was, he kept running until the finish line.',
            {'A': 'However', 'B': 'Whatever', 'C': 'Because', 'D': 'Unless'},
            'A',
            'however + 形容词 + 主语 + 系动词 = no matter how，引导让步状语从句；'
            '此处 however tired he was 意为「不管他多累」。',
            {'A': '正确。however + adj 引导让步状语从句。',
             'B': 'whatever 后接名词，不接形容词 tired。',
             'C': 'Because 表原因，与 kept running 的转折语气矛盾。',
             'D': 'Unless 表条件，不合逻辑。'},
            4, ASSESSMENT, common_wrong_answers=['C：忽略前后分句的让步关系'],
            error_types=[G], estimated_time=45, tags=['让步状语从句', 'however']),
    ],
}

# New authored wording must bypass the historical owner waiver; the strict
# source-provenance validator promotes only the verified output to STRUCTURE_OK.
QUESTIONS['GRAM-0006'][0]['version'] = 'QB v1.0+time-perspective-20261002-v1'
QUESTIONS['GRAM-0006'][0]['verification_status'] = 'NEEDS_REVIEW'
