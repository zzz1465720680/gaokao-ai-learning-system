# -*- coding: utf-8 -*-
"""
qbdata/grammar_nonfinite.py — 非谓语动词簇题库（Batch 1 · P0）

覆盖知识点：
  GRAM-0101 非谓语动词总览
  GRAM-0102 不定式作主语与表语（Batch 2 · P1 补充）
  GRAM-0103 不定式作宾语（Batch 2 · P1 补充）
  GRAM-0105 不定式作目的状语与结果状语
  GRAM-0106 动名词作主语与宾语（Batch 2 · P1 补充）
  GRAM-0107 动名词与不定式的意义差异（Batch 2 · P1 补充）
  GRAM-0108 现在分词作定语（Batch 2 · P1 补充）
  GRAM-0109 过去分词作定语（Batch 2 · P1 补充）
  GRAM-0110 现在分词作状语
  GRAM-0111 过去分词作状语
  GRAM-0112 非谓语三选一判断流程
  GRAM-0113 非谓语高频错误清单

题目全部为 AI 原创（source_type = AI_GENERATED，source_ref = SR-AI1），
难度按 SCHEMA §5 标注，解析含四要素（为什么对 / 考查点 / 干扰项为什么错 / 常见陷阱）。
"""
from _common import (mcq, fill, q, MCQ, FILL,
                     LEARN, PRACTICE, REVIEW, ASSESSMENT, DIAGNOSTIC, REMEDIATION, EXAM_SIM)

G = 'Grammar'

QUESTIONS = {

    # ============================================================ GRAM-0101 总览
    'GRAM-0101': [
        fill('The girl ____ (sit) by the window is my cousin.',
             'sitting',
             '句中已有谓语 is，括号给出的 sit 必须降级为非谓语。the girl 与 sit 是主动关系、动作同时进行，'
             '用现在分词 sitting 作后置定语。',
             2, LEARN, common_wrong_answers=['sits：又填了一个谓语，造成「一句两谓语」'],
             error_types=[G], estimated_time=40, tags=['分词作定语', '一句两谓语']),

        mcq('下列各句中，画线部分属于【非谓语动词】的是：',
            {'A': 'He <u>opened</u> the door quietly.',
             'B': 'The window <u>was broken</u> by the storm.',
             'C': 'The window <u>broken</u> by the storm has been repaired.',
             'D': 'She <u>has finished</u> her homework.'},
            'C',
            'C 句中主句谓语是 has been repaired，broken by the storm 只是修饰 the window 的后置定语，'
            '属非谓语（过去分词），表被动。A、B、D 画线部分都是句子的谓语动词。',
            {'A': 'opened 是主句谓语动词，一般过去时。',
             'B': 'was broken 是谓语（被动语态），不是非谓语。',
             'C': '正确。broken 不作谓语，只作定语修饰 the window。',
             'D': 'has finished 是谓语（现在完成时）。'},
            2, LEARN, common_wrong_answers=['B：看到 broken 是分词形式就误判为非谓语，忽略了它是被动语态的组成部分'],
            error_types=[G], estimated_time=45, tags=['数谓语']),

        fill('____ (face) with such a difficult task, she decided to ask for help.',
             'Faced',
             '句中已有谓语 decided，face 必须降级为非谓语。she 与 face 是被动关系（be faced with 固定搭配），'
             '用过去分词 Faced 作原因状语。',
             2, PRACTICE, secondary=['GRAM-0111'],
             common_wrong_answers=['Facing：误判为主动关系，忽略了 be faced with 的被动属性'],
             error_types=[G], estimated_time=45, tags=['分词作状语', 'be faced with']),

        fill('Would you like something ____ (drink)?',
             'to drink',
             '句中已有谓语 would like；不定式 to drink 作后置定语修饰 something，表示「可供喝的东西」。'
             '当被修饰词是 something / anything / nothing 等不定代词时，定语只能用不定式。',
             2, PRACTICE, common_wrong_answers=['drinking：误用动名词作后置定语'],
             error_types=[G], estimated_time=40, tags=['不定式作定语']),

        mcq('The teacher came in, ____ by a group of students.',
            {'A': 'following', 'B': 'followed', 'C': 'to follow', 'D': 'follow'},
            'B',
            '句中已有谓语 came。the teacher 与 follow 是被动关系（老师被学生跟着），'
            '用过去分词 followed 作伴随状语。',
            {'A': 'following 表主动，逻辑主语就变成 the teacher，成了「老师跟着学生」，与句意相反。',
             'B': '正确。老师被学生跟着，用过去分词表被动。',
             'C': 'to follow 表目的，「为了跟着学生进来」句意不通。',
             'D': 'follow 是谓语形式，句中已有 came，构成「一句两谓语」。'},
            3, PRACTICE, secondary=['GRAM-0111'],
            common_wrong_answers=['A：只看到「老师」是人就默认主动，没有判断被跟着的是谁'],
            error_types=[G], estimated_time=45, tags=['分词作状语', '主动被动']),

        fill('____ (not know) what to say, he kept silent.',
             'Not knowing',
             '非谓语的否定式要把 not 放在整个非谓语短语的最前面。he 与 know 是主动关系，'
             '故用 Not knowing 作原因状语。',
             3, REVIEW, common_wrong_answers=['Not known：误判为被动；Don\'t know：误用谓语形式'],
             error_types=[G], estimated_time=45, tags=['非谓语否定式']),

        mcq('下列句子中【有语法错误】的一句是（判断谓语与非谓语的使用）：',
            {'A': 'Having finished his homework, he went out to play.',
             'B': 'Being ill, he did not go to school.',
             'C': 'Walked along the street, I met an old friend.',
             'D': 'To catch the early bus, he got up at five.'},
            'C',
            'C 的错误在于 Walked：I 与 walk 是主动关系，应用现在分词 Walking 作时间状语。'
            'A 用完成式表动作先于主句谓语，B 表原因，D 表目的，三者均正确。',
            {'A': '正确。Having finished 表动作发生在 went out 之前，且是主动关系。',
             'B': '正确。Being ill 作原因状语，主动关系。',
             'C': '错误（本题答案）。I 主动沿街走，应用 Walking along the street。',
             'D': '正确。To catch 作目的状语。'},
            3, DIAGNOSTIC, common_wrong_answers=['B：觉得 Being 开头不自然，其实 Being + 形容词作状语完全合法'],
            error_types=[G], estimated_time=50, tags=['分词主动被动', '悬垂']),

        mcq('____ from space, the earth looks like a blue ball.',
            {'A': 'Seeing', 'B': 'To see', 'C': 'Seen', 'D': 'See'},
            'C',
            'the earth 与 see 是被动关系（地球被人从太空看），用过去分词 Seen 作状语。'
            '这是「分词作状语」最典型的被动考点。',
            {'A': 'Seeing 表主动，逻辑主语就成了 the earth，地球不能「看」，逻辑不通。',
             'B': 'To see 表目的，「为了看地球」句意不通。',
             'C': '正确。地球被看，用过去分词。',
             'D': 'See 是谓语形式，句中已有谓语 looks，构成「一句两谓语」。'},
            4, ASSESSMENT, secondary=['GRAM-0111'],
            common_wrong_answers=['A：看到 see 就选主动形式，没有判断逻辑主语 the earth 是被看的一方'],
            error_types=[G], estimated_time=45, tags=['分词作状语', '主动被动']),
    ],

    # ============================================================ GRAM-0105 不定式作目的/结果状语
    'GRAM-0105': [
        mcq('He got up early ____ the first bus.',
            {'A': 'catching', 'B': 'to catch', 'C': 'caught', 'D': 'catch'},
            'B',
            '「早起」的目的是「赶头班车」，目的状语用不定式 to do。',
            {'A': 'catching 表主动或伴随，不能表达「为了……」的目的。',
             'B': '正确。to catch 作目的状语。',
             'C': 'caught 是过去分词，表被动或完成，与目的无关。',
             'D': 'catch 是谓语形式，句中已有 got up，构成「一句两谓语」。'},
            2, LEARN, common_wrong_answers=['A：把目的误当作伴随动作'],
            error_types=[G], estimated_time=35, tags=['目的状语']),

        fill('____ (improve) his English, he reads English newspapers every day.',
             'To improve',
             '目的状语置于句首时用不定式，首字母大写：To improve his English。'
             '「读英文报纸」的目的是「提高英语」。',
             2, LEARN, common_wrong_answers=['Improving：误用分词，无法表达目的'],
             error_types=[G], estimated_time=40, tags=['目的状语', '句首不定式']),

        mcq('He hurried to the station, only ____ that the train had left.',
            {'A': 'finding', 'B': 'found', 'C': 'to find', 'D': 'find'},
            'C',
            '「only + 不定式」表出乎意料的、令人失望的结果，是本结构的高频固定用法。',
            {'A': 'finding 表伴随或自然结果，不能表达「没想到……」的意外语气。',
             'B': 'found 是谓语形式，句中已有 hurried。',
             'C': '正确。only to find 表出乎意料的结果。',
             'D': 'find 是谓语形式，构成「一句两谓语」。'},
            3, PRACTICE, common_wrong_answers=['A：只知道 doing 作伴随，漏掉 only to do 这个结果状语固定结构'],
            error_types=[G], estimated_time=45, tags=['结果状语', 'only to do']),

        mcq('Would you be so kind as ____ me a hand?',
            {'A': 'giving', 'B': 'to give', 'C': 'give', 'D': 'given'},
            'B',
            'so kind as to do 是固定结构（相当于 so kind as to = kind enough to），'
            'as 后面只能接不定式。',
            {'A': 'giving 不能与 as 搭配构成该固定结构。',
             'B': '正确。so + adj. + as to do 为固定搭配。',
             'C': 'give 是谓语形式，句中已有 would be。',
             'D': 'given 是过去分词，与该结构不搭。'},
            3, PRACTICE, common_wrong_answers=['A：把 as 当成介词，误接动名词'],
            error_types=[G], estimated_time=45, tags=['固定结构', 'so as to']),

        fill('She opened the window ____ (let) in some fresh air.',
             'to let',
             '「开窗」的目的是「让新鲜空气进来」，用不定式 to let 作目的状语。',
             3, PRACTICE, common_wrong_answers=['letting：把目的状语误写成伴随状语'],
             error_types=[G], estimated_time=40, tags=['目的状语']),

        mcq('The hall is big enough ____ 500 people.',
            {'A': 'holding', 'B': 'held', 'C': 'to hold', 'D': 'hold'},
            'C',
            'adj. + enough + to do 是固定结构，enough 后接不定式表示「足以做某事」。',
            {'A': 'holding 不能用在 enough 之后。',
             'B': 'held 是过去分词，与该结构不符。',
             'C': '正确。enough to do 表「足以……」。',
             'D': 'hold 是谓语形式，句中已有 is。'},
            3, REVIEW, common_wrong_answers=['A：凭「后面接动名词」的错觉选错'],
            error_types=[G], estimated_time=40, tags=['enough to do']),

        mcq('____ from his accent, he must be from the south.',
            {'A': 'Judged', 'B': 'Judging', 'C': 'To judge', 'D': 'Judge'},
            'B',
            'Judging from / Judging by 是固定的分词短语，相当于插入语，'
            '其逻辑主语不要求与主句主语一致，因此用现在分词 Judging。',
            {'A': 'Judged from 不成立；该固定表达只能用现在分词形式。',
             'B': '正确。Judging from 为固定用法。',
             'C': 'To judge from 不用于此固定结构。',
             'D': 'Judge 是谓语形式，句中已有 must be。'},
            4, DIAGNOSTIC, common_wrong_answers=['A：机械套用「被动用过去分词」，忽略了固定短语例外'],
            error_types=[G], estimated_time=45, tags=['固定分词短语', '例外']),

        mcq('In order ____ the meeting on time, they set out very early.',
            {'A': 'attending', 'B': 'to attend', 'C': 'attended', 'D': 'attend'},
            'B',
            'in order to do 是目的状语的固定表达，in order 后必须接不定式。',
            {'A': 'attending 不能与 in order 搭配。',
             'B': '正确。in order to do 表目的。',
             'C': 'attended 是过去分词，不表目的。',
             'D': 'attend 是谓语形式，句中已有 set out。'},
            4, EXAM_SIM, common_wrong_answers=['A：把 in order to 的 to 误当成介词'],
            error_types=[G], estimated_time=40, tags=['in order to']),
    ],

    # ============================================================ GRAM-0110 现在分词作状语
    'GRAM-0110': [
        mcq('____ the news, she could not help crying.',
            {'A': 'Heard', 'B': 'Hearing', 'C': 'To hear', 'D': 'Hear'},
            'B',
            'she 与 hear 是主动关系（她听到消息），且与主句谓语同时发生，用现在分词 Hearing 作时间/原因状语。',
            {'A': 'Heard 表被动，逻辑主语成了「被听到」，不通。',
             'B': '正确。主动关系用现在分词。',
             'C': 'To hear 表目的，句意不通。',
             'D': 'Hear 是谓语形式，句中已有 could not help。'},
            2, LEARN, common_wrong_answers=['A：看到 hear 是「被听到」的动词就直接选过去分词，没有判断主语'],
            error_types=[G], estimated_time=40, tags=['分词作状语']),

        fill('____ (walk) along the river, I met an old friend.',
             'Walking',
             'I 与 walk 是主动关系，且与 met 同时发生，用现在分词 Walking 作时间状语。',
             3, LEARN, common_wrong_answers=['Walked：误判为被动'],
             error_types=[G], estimated_time=40, tags=['分词作状语']),

        mcq('The students went out of the classroom, ____ and laughing.',
            {'A': 'talked', 'B': 'talking', 'C': 'to talk', 'D': 'talk'},
            'B',
            'and 连接两个并列的非谓语成分，后面是 laughing，前面必须同为现在分词，'
            '故用 talking，二者一起作伴随状语。',
            {'A': 'talked 与 laughing 不对称，且表被动。',
             'B': '正确。与 laughing 保持结构一致，共同作伴随状语。',
             'C': 'to talk 与 laughing 不并列。',
             'D': 'talk 是谓语形式，句中已有 went out。'},
            3, PRACTICE, common_wrong_answers=['D：只看到 and 就补一个谓语，忽略了前后必须结构一致'],
            error_types=[G], estimated_time=45, tags=['并列非谓语', '结构一致']),

        fill('____ (be) a student, he works hard.',
             'Being',
             'he 与 be 是主动关系，Being a student 作原因状语。'
             '注意 Being 开头作状语完全合法，不要因「读起来奇怪」而改写。',
             3, PRACTICE, common_wrong_answers=['Been：误用过去分词，been 不能单独作状语'],
             error_types=[G], estimated_time=40, tags=['being 作状语']),

        mcq('____ his homework, he went to bed.',
            {'A': 'Finished', 'B': 'Having finished', 'C': 'To finish', 'D': 'Finish'},
            'B',
            '「完成作业」发生在「上床睡觉」之前，且是主动关系，'
            '用现在分词的完成式 Having finished 表动作先于主句谓语。',
            {'A': 'Finished 表被动，he 与 finish 是主动关系，不通。',
             'B': '正确。完成式表先于主句谓语。',
             'C': 'To finish 表目的，「为了完成作业才去睡觉」不合逻辑。',
             'D': 'Finish 是谓语形式，构成「一句两谓语」。'},
            4, PRACTICE, common_wrong_answers=['A：只看「作业被完成」就选过去分词，忽略了逻辑主语是 he'],
            error_types=[G], estimated_time=45, tags=['分词完成式', '时间先后']),

        fill('____ (not have) enough money, he could not buy the book.',
             'Not having',
             '非谓语否定式 not 置前；having 是实义动词 have（有）的现在分词一般式，'
             'Not having enough money 作原因状语，表示「因为没有足够的钱」。'
             '这里没有 having + 过去分词的结构，不是完成式。',
             3, REVIEW, common_wrong_answers=['Not had：误用过去分词；Having not：not 位置错误'],
             error_types=[G], estimated_time=50, tags=['非谓语否定式', '现在分词一般式']),

        mcq('下列句子中【有语法错误】的一句是（判断分词作状语）：',
            {'A': 'Walking down the street, a car hit me.',
             'B': 'Walking down the street, I saw a car.',
             'C': 'Hearing the news, she burst into tears.',
             'D': 'Being tired, he went to bed early.'},
            'A',
            'A 犯的是「分词悬垂」：Walking 的逻辑主语必须与主句主语一致，'
            '而主句主语是 a car，成了「车在街上走」。应改为 Walking down the street, I was hit by a car. '
            '或 As I was walking down the street, a car hit me.',
            {'A': '错误（本题答案）。分词逻辑主语与主句主语不一致，属悬垂。',
             'B': '正确。Walking 的逻辑主语就是 I。',
             'C': '正确。Hearing 的逻辑主语是 she。',
             'D': '正确。Being tired 的逻辑主语是 he。'},
            4, DIAGNOSTIC, common_wrong_answers=['D：觉得 Being 不自然而误选，实际完全正确'],
            error_types=[G, 'Logic'], estimated_time=50, tags=['分词悬垂']),

        mcq('____ around, she found the classroom empty.',
            {'A': 'Looked', 'B': 'Looking', 'C': 'To look', 'D': 'Look'},
            'B',
            'she 与 look 是主动关系，Looking around 作时间状语。',
            {'A': 'Looked 表被动，she 是主动看的一方，不通。',
             'B': '正确。主动关系用现在分词。',
             'C': 'To look 表目的，与句意不符。',
             'D': 'Look 是谓语形式，构成「一句两谓语」。'},
            4, ASSESSMENT, common_wrong_answers=['A：把 look 当作「被看」处理'],
            error_types=[G], estimated_time=40, tags=['分词作状语']),
    ],

    # ============================================================ GRAM-0111 过去分词作状语
    'GRAM-0111': [
        mcq('____ in 1636, Harvard is one of the oldest universities in the US.',
            {'A': 'Founding', 'B': 'Founded', 'C': 'To found', 'D': 'Found'},
            'B',
            'Harvard 与 found（创建）是被动关系（哈佛被创建），用过去分词 Founded 作时间状语。',
            {'A': 'Founding 表主动，哈佛不能「创建」自己。',
             'B': '正确。被动关系用过去分词。',
             'C': 'To found 表目的，句意不通。',
             'D': 'Found 若看作 find 的过去式则是谓语，构成「一句两谓语」；此处应为 founded。'},
            2, LEARN, common_wrong_answers=['A：忽略哈佛是「被创建」的一方'],
            error_types=[G], estimated_time=40, tags=['分词作状语', '被动']),

        fill('____ (give) more time, we could have done it better.',
             'Given',
             'we 与 give 是被动关系（被给更多时间），Given more time 作条件状语，'
             '相当于 If we had been given more time。',
             3, LEARN, common_wrong_answers=['Giving：误判为主动'],
             error_types=[G], estimated_time=45, tags=['分词作条件状语']),

        mcq('____ by his teacher, he worked even harder.',
            {'A': 'Encouraging', 'B': 'Encouraged', 'C': 'To encourage', 'D': 'Encourage'},
            'B',
            'he 与 encourage 是被动关系（被老师鼓励），用过去分词 Encouraged 作原因状语。',
            {'A': 'Encouraging 表主动，成了「他鼓励（别人）」，与句意相反。',
             'B': '正确。被动关系用过去分词。',
             'C': 'To encourage 表目的，句意不通。',
             'D': 'Encourage 是谓语形式，构成「一句两谓语」。'},
            3, PRACTICE, common_wrong_answers=['A：看到 encourage 后接人，就误以为主语是主动的一方'],
            error_types=[G], estimated_time=45, tags=['分词作状语']),

        fill('____ (compare) with the old one, the new model is much better.',
             'Compared',
             'Compared with / Compared to 是固定分词短语，表被动比较。'
             'the new model 是被比较的对象，故用过去分词 Compared。',
             3, PRACTICE, common_wrong_answers=['Comparing：compared with/to 为固定被动结构，不能改主动'],
             error_types=[G], estimated_time=45, tags=['固定分词短语', 'compared with']),

        mcq('____ in a hurry, the work was not done well.',
            {'A': 'Doing', 'B': 'Done', 'C': 'To do', 'D': 'Do'},
            'B',
            'the work 与 do 是被动关系（工作被做），Done in a hurry 作原因状语。',
            {'A': 'Doing 表主动，逻辑主语成了 the work，工作不能主动做。',
             'B': '正确。被动关系用过去分词。',
             'C': 'To do 表目的，句意不通。',
             'D': 'Do 是谓语形式，构成「一句两谓语」。'},
            4, PRACTICE, common_wrong_answers=['A：没有检查逻辑主语 the work 与 do 的被动关系'],
            error_types=[G], estimated_time=45, tags=['分词作状语', '被动']),

        fill('____ (satisfy) with the result, the manager smiled.',
             'Satisfied',
             'the manager 与 satisfy 是被动关系（be satisfied with 固定搭配），'
             '用过去分词 Satisfied 作原因状语。',
             3, REVIEW, common_wrong_answers=['Satisfying：误用主动形式；注意 satisfying 意为「令人满意的」'],
             error_types=[G], estimated_time=40, tags=['-ed/-ing 形容词', 'be satisfied with']),

        mcq('____ in thought, he did not notice me.',
            {'A': 'Losing', 'B': 'Lost', 'C': 'To lose', 'D': 'Lose'},
            'B',
            'be lost in thought 是固定搭配，表「陷入沉思」，用过去分词 Lost 作状语。'
            '此处不是「他丢了自己」，而是固定被动结构。',
            {'A': 'Losing 表主动，不能构成 be lost in thought 的固定含义。',
             'B': '正确。Lost in thought 为固定表达。',
             'C': 'To lose 表目的，句意不通。',
             'D': 'Lose 是谓语形式，构成「一句两谓语」。'},
            4, DIAGNOSTIC, common_wrong_answers=['A：按「他主动陷入沉思」选主动形式，忽略固定搭配'],
            error_types=[G], estimated_time=45, tags=['固定搭配', 'be lost in']),

        fill('____ (face) with so many difficulties, he never gave up.',
             'Faced',
             'be faced with 是固定搭配，表「面对」。he 与 face 构成被动关系，'
             '用过去分词 Faced 作状语。',
             4, EXAM_SIM, common_wrong_answers=['Facing：口语中 Facing 也可接受，但高考标准答案为 Faced（be faced with）'],
             error_types=[G], estimated_time=45, tags=['be faced with', '高频考点']),
    ],

    # ============================================================ GRAM-0112 三选一判断流程
    'GRAM-0112': [
        mcq('非谓语「三选一」判断流程的【第一步】是：',
            {'A': '判断主动还是被动', 'B': '数句中谓语动词的个数', 'C': '判断时态', 'D': '检查主谓一致'},
            'B',
            '第一步必须先数谓语：句中已有谓语 → 该空填非谓语；没有谓语 → 该空填谓语形式。'
            '顺序不能颠倒，否则会在「该填谓语还是非谓语」上直接出错。',
            {'A': '主动被动是第二步，必须在确认该空为非谓语之后才有意义。',
             'B': '正确。数谓语是第一步，也是决定性的分水岭。',
             'C': '时态判断属于谓语形式的范畴，若第一步判定为非谓语则不需要。',
             'D': '主谓一致是谓语层面的问题，不是非谓语三选一的第一步。'},
            3, LEARN, common_wrong_answers=['A：跳过数谓语直接判主动被动，是最常见的流程性错误'],
            error_types=[G, 'Strategy'], estimated_time=40, tags=['解题流程']),

        fill('The problem ____ (discuss) at yesterday\'s meeting was solved.',
             'discussed',
             '句中已有谓语 was solved，discuss 须降级为非谓语。the problem 与 discuss 是被动关系，'
             '且讨论发生在过去（yesterday），用过去分词 discussed 作后置定语。',
             3, LEARN, common_wrong_answers=['discussing：误判为主动；to be discussed：误判为将来'],
             error_types=[G], estimated_time=45, tags=['分词作定语', '三步流程']),

        fill('____ (not invite) to the party, she felt unhappy.',
             'Not invited',
             'she 与 invite 是被动关系（她没有被邀请），非谓语否定式 not 置前，'
             '合成 Not invited 作原因状语。',
             3, PRACTICE, common_wrong_answers=['Not inviting：误判主动；Inviting not：not 位置错误'],
             error_types=[G], estimated_time=45, tags=['非谓语否定式', '被动']),

        mcq('____ the instructions, he made a serious mistake.',
            {'A': 'Not following', 'B': 'Not followed', 'C': 'Not to follow', 'D': 'Not follow'},
            'A',
            'he 与 follow 是主动关系（他没有遵循说明），非谓语否定式 not 置前，'
            '用 Not following 作原因状语。',
            {'A': '正确。主动关系 + 否定式 not 置前。',
             'B': 'Not followed 表被动，he 是主动不遵循的一方。',
             'C': 'Not to follow 表目的，句意不通。',
             'D': 'Not follow 是谓语形式，构成「一句两谓语」。'},
            4, PRACTICE, common_wrong_answers=['B：看到 instructions 就觉得是「被遵循」，搞错了逻辑主语'],
            error_types=[G], estimated_time=45, tags=['非谓语否定式', '逻辑主语']),

        mcq('____ many times, but he still did not understand it.',
            {'A': 'Having been told', 'B': 'Told', 'C': 'Being told', 'D': 'He had been told'},
            'D',
            '句中有并列连词 but，它连接的是两个【并列分句】，因此逗号前必须是完整的句子，'
            '需要有主语和谓语，故选 He had been told。这是「非谓语 vs 并列句」的经典陷阱。',
            {'A': 'Having been told 是非谓语，不能单独构成一个分句。',
             'B': 'Told 是非谓语，同样不能作分句谓语。',
             'C': 'Being told 是非谓语，不能作分句谓语。',
             'D': '正确。but 要求前后都是完整分句。'},
            4, PRACTICE, common_wrong_answers=['A：看到逗号就条件反射填非谓语，忽略了 but 是并列连词'],
            error_types=[G, 'Logic'], estimated_time=50, tags=['并列句陷阱', 'but']),

        fill('____ (see) from the top of the hill, the city looks beautiful.',
             'Seen',
             'the city 与 see 是被动关系（城市被看），用过去分词 Seen 作状语。'
             '注意逻辑主语是 the city 而不是 the hill。',
             3, REVIEW, common_wrong_answers=['Seeing：误判为主动，且误把 the hill 当逻辑主语'],
             error_types=[G], estimated_time=40, tags=['分词作状语', '逻辑主语']),

        mcq('下列句子中【有语法错误】的一句是（判断非谓语的主动与被动）：',
            {'A': 'Having finished the work, he went home.',
             'B': 'Finished the work, he went home.',
             'C': 'Not knowing the way, he asked a policeman.',
             'D': 'Compared with his brother, he is taller.'},
            'B',
            'B 的错误在于 Finished：he 与 finish 是主动关系（他自己完成工作），'
            '应用现在分词完成式 Having finished。Finished 只能表被动或完成状态，'
            '无法表达「他主动完成」这一关系。',
            {'A': '正确。主动 + 先于主句谓语，用 Having finished。',
             'B': '错误（本题答案）。主动关系误用了过去分词。',
             'C': '正确。主动关系 + 否定式。',
             'D': '正确。Compared with 为固定被动结构。'},
            4, DIAGNOSTIC, common_wrong_answers=['A：认为完成式过于复杂而误选 B'],
            error_types=[G], estimated_time=50, tags=['完成式', '主动被动']),

        fill('____ (give) another chance, he would succeed.',
             'Given',
             'he 与 give 是被动关系（被再给一次机会），Given another chance 作条件状语，'
             '相当于 If he were given another chance。',
             4, EXAM_SIM, common_wrong_answers=['Giving：误判为主动'],
             error_types=[G], estimated_time=45, tags=['分词作条件状语', '虚拟']),
    ],

    # ============================================================ GRAM-0113 高频错误清单
    'GRAM-0113': [
        mcq('按标准书面英语判断，下列哪句把两个完整分句直接连写，缺少连接或分隔？',
            {'A': 'He sat there, reading a book.',
             'B': 'He sat there he read a book.',
             'C': 'Reading a book, he sat there.',
             'D': 'He sat there and read a book.'},
            'B',
            'B 把 He sat there 和 he read a book 两个完整分句直接连写，既没有连接词，也没有适当标点分隔。'
            '可改为 He sat there and read a book.，或用分号分隔两个完整分句。'
            'A、C 用分词作状语；D 的 sat 与 read 由 and 连接，共用主语 He。不能只数动词就判错。',
            {'A': '正确。reading 是非谓语，作伴随状语。',
             'B': '错误（本题答案）。两个完整分句直接连写，缺少连接词或适当标点分隔。',
             'C': '正确。Reading 是非谓语作状语。',
             'D': '正确。and 连接共用主语 He 的两个并列谓语，不是两个各有主语的完整分句。'},
            2, LEARN, common_wrong_answers=['D：误以为 D 也是一句两谓语，其实 and 已把两个谓语合法并列'],
            error_types=[G], estimated_time=45, tags=['一句两谓语', '并列连词']),

        mcq('下列句子中，存在「分词悬垂」错误的是：',
            {'A': 'Looking out of the window, I saw a bird.',
             'B': 'Looking out of the window, a bird was seen by me.',
             'C': 'Seeing the teacher, the students stood up.',
             'D': 'Hearing the bell, they stopped talking.'},
            'B',
            'B 中 Looking 的逻辑主语必须与主句主语一致，但主句主语是 a bird，'
            '成了「鸟在向窗外看」，属分词悬垂。应改为 Looking out of the window, I saw a bird.',
            {'A': '正确。Looking 的逻辑主语就是 I。',
             'B': '错误（本题答案）。逻辑主语不一致，属悬垂。',
             'C': '正确。Seeing 的逻辑主语是 the students。',
             'D': '正确。Hearing 的逻辑主语是 they。'},
            3, LEARN, common_wrong_answers=['B：只注意句子「读得通」，没有检查分词逻辑主语'],
            error_types=[G, 'Logic'], estimated_time=45, tags=['分词悬垂']),

        fill('When he was asked why he did it, he said nothing.（改写为分词作状语）\n'
             '改写：____ why he did it, he said nothing.',
             'Asked',
             '从句主语 he 与主句主语一致，可省略主语和 be 动词，保留过去分词 Asked，'
             '作时间状语。',
             3, PRACTICE, common_wrong_answers=['Asking：误判为主动，he 是被问的一方'],
             error_types=[G], estimated_time=50, tags=['状语从句化简', '被动']),

        mcq('The old man, ____ by the doctors, is recovering quickly.',
            {'A': 'treating', 'B': 'treated', 'C': 'to treat', 'D': 'treat'},
            'B',
            'the old man 与 treat 是被动关系（老人被医生治疗），用过去分词 treated 作后置定语。',
            {'A': 'treating 表主动，老人不能「治疗」医生。',
             'B': '正确。被动关系用过去分词作定语。',
             'C': 'to treat 表将来或目的，与「正在康复」的语境不符。',
             'D': 'treat 是谓语形式，句中已有 is recovering。'},
            3, PRACTICE, common_wrong_answers=['A：忽略老人是被治疗的一方'],
            error_types=[G], estimated_time=40, tags=['-ed/-ing', '分词作定语']),

        mcq('Remember ____ the door when you leave.',
            {'A': 'locking', 'B': 'to lock', 'C': 'lock', 'D': 'locked'},
            'B',
            'remember to do 表示「记得去做（还没做）」，remember doing 表示「记得做过（已经做了）」。'
            '本句说「离开时记得锁门」，动作尚未发生，故用 to lock。',
            {'A': 'remember locking 意为「记得锁过门」，与「离开时」的将来语境不符。',
             'B': '正确。动作未发生，用 to do。',
             'C': 'lock 是谓语形式，句中已有 Remember。',
             'D': 'locked 是过去分词，不能作 remember 的宾语。'},
            4, PRACTICE, common_wrong_answers=['A：混淆 remember to do 与 remember doing'],
            error_types=[G, 'Misunderstanding'], estimated_time=45, tags=['to do/doing 语义差异']),

        mcq('I will never forget ____ the Great Wall for the first time.',
            {'A': 'visiting', 'B': 'to visit', 'C': 'visit', 'D': 'visited'},
            'A',
            'forget doing 表示「忘记做过某事（已做）」；forget to do 表示「忘记去做某事（未做）」。'
            '「第一次游长城」已经发生过，故用 visiting。',
            {'A': '正确。动作已发生，用动名词。',
             'B': 'forget to visit 意为「忘记去游长城」，与「永远不会忘记」矛盾。',
             'C': 'visit 是谓语形式，句中已有 will forget。',
             'D': 'visited 是过去分词，不能作 forget 的宾语。'},
            3, REVIEW, common_wrong_answers=['B：只背「forget to do」，没有结合「已发生/未发生」判断'],
            error_types=[G, 'Misunderstanding'], estimated_time=45, tags=['to do/doing 语义差异']),

        mcq('下列句子中【有语法错误】的一句是（判断 to 的词性）：',
            {'A': 'He devoted himself to helping others.',
             'B': 'He is used to getting up early.',
             'C': 'He looked forward to see you.',
             'D': 'He objects to being treated like that.'},
            'C',
            'look forward to 中的 to 是【介词】，后面必须接名词或动名词，'
            '应改为 looked forward to seeing you。A、B、D 中的 to 也都是介词，用法正确。',
            {'A': '正确。devote oneself to doing，to 为介词。',
             'B': '正确。be used to doing 表「习惯于」，to 为介词。',
             'C': '错误（本题答案）。look forward to 后应接 doing。',
             'D': '正确。object to doing，to 为介词。'},
            4, DIAGNOSTIC, common_wrong_answers=['C：把 look forward to 的 to 误当成不定式符号'],
            error_types=[G], estimated_time=50, tags=['to 作介词', '高频易错']),

        mcq('____ hard, and you will succeed.',
            {'A': 'Working', 'B': 'Work', 'C': 'To work', 'D': 'Worked'},
            'B',
            '「祈使句 + and/or + 陈述句」是固定结构，and 之前必须是祈使句，'
            '用动词原形 Work 作谓语。',
            {'A': 'Working 是非谓语，不能构成祈使句。',
             'B': '正确。祈使句用动词原形开头。',
             'C': 'To work 是非谓语，不能构成祈使句。',
             'D': 'Worked 是过去式，不能构成祈使句。'},
            4, EXAM_SIM, common_wrong_answers=['A：看到逗号就条件反射填非谓语，忽略了祈使句 + and 的固定结构'],
            error_types=[G, 'Logic'], estimated_time=45, tags=['祈使句 + and', '固定结构']),
    ],

    # ============================================================ GRAM-0102 不定式作主语与表语（Batch 2）
    'GRAM-0102': [
        mcq('____ is a good habit to read English aloud every morning.',
            {'A': 'That', 'B': 'This', 'C': 'It', 'D': 'What'},
            'C',
            '真正的主语是 to read English aloud every morning，'
            '作主语的不定式后置时必须用形式主语 it，且 it 不可换成 that/this。',
            {'A': 'that 不能作形式主语指代后置的不定式。',
             'B': 'this 同样不能作形式主语。',
             'C': '正确。It 作形式主语，不定式后置。',
             'D': 'what 引导名词性从句，此处结构不符。'},
            2, PRACTICE, common_wrong_answers=['A：受中文「那是个好习惯」影响误选 that'],
            error_types=[G], estimated_time=35, tags=['形式主语 it', '不定式作主语']),

        mcq('It took the firefighters nearly two hours ____ the fire under control.',
            {'A': 'bring', 'B': 'bringing', 'C': 'to bring', 'D': 'brought'},
            'C',
            'It takes/took sb + 时间 + to do sth 是固定句型，'
            '真正主语是不定式 to bring，it 作形式主语。',
            {'A': 'bring 是动词原形，不能作真正主语。',
             'B': 'bringing 是动名词，该句型中不用。',
             'C': '正确。It took sb time to do sth。',
             'D': 'brought 是过去式/分词，不能作主语。'},
            2, PRACTICE, common_wrong_answers=['B：混淆 It takes ... to do 与 spend time doing 两个句型'],
            error_types=[G], estimated_time=40, tags=['It takes...to do', '固定句型']),

        fill('It is necessary for us ____ (set) a clear deadline for the project.',
             'to set',
             'It is + adj + for sb + to do 是固定结构，it 作形式主语，'
             '真正主语是 to set a clear deadline。',
             1, PRACTICE, common_wrong_answers=['setting：该结构中用不定式而非动名词'],
             error_types=[G], estimated_time=30, tags=['形式主语 it', 'for sb to do']),

        mcq('It ____ every student half an hour to finish the reading task.',
            {'A': 'spends', 'B': 'takes', 'C': 'costs', 'D': 'pays'},
            'B',
            'It takes sb + 时间 + to do 是固定搭配；spend 的主语必须是人，'
            'cost 的主语是物但不能接不定式结构，pay 的主语是人。',
            {'A': 'spends 的主语必须是人，不能用 it。',
             'B': '正确。It takes sb time to do sth。',
             'C': 'costs 常用于 It costs sb money to do，表花费金钱，不与时间段搭配。',
             'D': 'pays 的主语必须是人。'},
            2, REVIEW, common_wrong_answers=['C：混淆 cost 与 takes 的适用对象'],
            error_types=[G], estimated_time=35, tags=['It takes sb time to do']),

        mcq('下列句子中【有语法错误】的一句是（判断形式主语）：',
            {'A': 'It is necessary to set a deadline for the project.',
             'B': 'To master a skill requires patient practice.',
             'C': 'My advice is to start with easy passages.',
             'D': 'That is important for us to keep a balance between study and rest.'},
            'D',
            '作主语的不定式后置时，形式主语只能用 it，'
            'D 应改为 It is important for us to keep a balance between study and rest.',
            {'A': '正确。it 作形式主语，不定式后置。',
             'B': '正确。不定式短语直接作主语。',
             'C': '正确。不定式作表语，说明 advice 的内容。',
             'D': '错误（本题答案）。形式主语误用 that，应为 it。'},
            4, DIAGNOSTIC, common_wrong_answers=['D：以为 that 与 it 作形式主语可以互换'],
            error_types=[G], estimated_time=50, tags=['形式主语 it', '高频易错']),

        mcq('It was wise of you ____ the offer without hesitation.',
            {'A': 'to accept', 'B': 'accepting', 'C': 'accept', 'D': 'accepted'},
            'A',
            'It is + adj + of sb + to do 中，形容词 wise 说明人的品质，'
            '用 of sb；真正主语是不定式 to accept。',
            {'A': '正确。It is wise of sb to do。',
             'B': 'accepting 不能作该句型的真正主语。',
             'C': 'accept 是原形，不能作主语。',
             'D': 'accepted 是过去式/分词，不能作主语。'},
            3, ASSESSMENT, common_wrong_answers=['B：忽略 of sb to do 结构中不定式的地位'],
            error_types=[G], estimated_time=40, tags=['of sb to do', '不定式作主语']),
    ],

    # ============================================================ GRAM-0103 不定式作宾语（Batch 2）
    'GRAM-0103': [
        mcq('We cannot afford ____ abroad this summer, so we plan to travel locally.',
            {'A': 'travel', 'B': 'traveling', 'C': 'to travel', 'D': 'traveled'},
            'C',
            'afford 属于只能接不定式作宾语的动词（afford to do），'
            '表示「负担得起做某事」。',
            {'A': 'travel 是原形，不能直接作 afford 的宾语。',
             'B': 'afford 后不接动名词。',
             'C': '正确。afford to do 固定搭配。',
             'D': 'traveled 是过去式/分词，不能作宾语。'},
            2, PRACTICE, common_wrong_answers=['B：把 afford 当成 enjoy 类只接 doing 的动词'],
            error_types=[G], estimated_time=40, tags=['afford to do', '不定式作宾语']),

        mcq('He refused ____ the money because it was not his.',
            {'A': 'to take', 'B': 'taking', 'C': 'take', 'D': 'took'},
            'A',
            'refuse 只能接不定式作宾语（refuse to do），表示「拒绝做某事」。',
            {'A': '正确。refuse to do 固定搭配。',
             'B': 'refuse 后不接动名词。',
             'C': 'take 是原形，不能作宾语。',
             'D': 'took 是过去式，不能作宾语。'},
            2, PRACTICE, common_wrong_answers=['B：把 refuse 与 deny（接 doing）混淆'],
            error_types=[G], estimated_time=35, tags=['refuse to do']),

        fill('At last the climbers managed ____ (reach) the top before dark.',
             'to reach',
             'manage 只能接不定式作宾语（manage to do），表示「设法成功做成某事」。',
             2, PRACTICE, common_wrong_answers=['reaching：manage 后不接动名词'],
             error_types=[G], estimated_time=35, tags=['manage to do']),

        mcq('I really do not know ____ with the old furniture, for it is too heavy to move.',
            {'A': 'what to do', 'B': 'how to do', 'C': 'to do what', 'D': 'doing what'},
            'A',
            '「疑问词 + 不定式」可作宾语；do 是及物动词，缺宾语，'
            '所以用 what to do（做什么）；how to do 缺宾语，应为 how to do it。',
            {'A': '正确。what 作 do 的宾语。',
             'B': 'how to do 后缺宾语，应为 how to do it。',
             'C': '不定式结构中疑问词前置，语序错误。',
             'D': 'doing 不能与疑问词这样连用作宾语。'},
            3, REVIEW, common_wrong_answers=['B：没检查 do 是及物动词、需要自己的宾语'],
            error_types=[G], estimated_time=45, tags=['疑问词+不定式', 'what to do']),

        mcq('下列句子中【有语法错误】的一句是（判断只接不定式的动词）：',
            {'A': 'She decided to apply for the scholarship.',
             'B': 'They agreed to share the cost equally.',
             'C': 'He managed finishing the work ahead of time.',
             'D': 'We hope to see you at the party.'},
            'C',
            'manage 只能接不定式作宾语，'
            'C 应改为 He managed to finish the work ahead of time.',
            {'A': '正确。decide to do。',
             'B': '正确。agree to do。',
             'C': '错误（本题答案）。manage 后应接 to do。',
             'D': '正确。hope to do。'},
            3, DIAGNOSTIC, common_wrong_answers=['C：把 manage 与 finish/enjoy 类接 doing 的动词混淆'],
            error_types=[G], estimated_time=45, tags=['manage to do', '高频易错']),

        mcq('The company promised ____ a reply within three working days.',
            {'A': 'giving', 'B': 'to give', 'C': 'give', 'D': 'given'},
            'B',
            'promise 只能接不定式作宾语（promise to do），表示「承诺做某事」。',
            {'A': 'promise 后不接动名词。',
             'B': '正确。promise to do 固定搭配。',
             'C': 'give 是原形，不能作宾语。',
             'D': 'given 是过去分词，不能作宾语。'},
            3, ASSESSMENT, common_wrong_answers=['A：把 promise 与 consider（接 doing）混淆'],
            error_types=[G], estimated_time=40, tags=['promise to do']),
    ],

    # ============================================================ GRAM-0106 动名词作主语与宾语（Batch 2）
    'GRAM-0106': [
        mcq('Would you mind ____ the window? It is a bit cold inside.',
            {'A': 'to close', 'B': 'closing', 'C': 'close', 'D': 'closed'},
            'B',
            'mind 只能接动名词作宾语（mind doing），表示「介意做某事」。',
            {'A': 'mind 后不接不定式。',
             'B': '正确。mind doing 固定搭配。',
             'C': 'close 是原形，不能作 mind 的宾语。',
             'D': 'closed 是过去式/分词，不能作宾语。'},
            2, PRACTICE, common_wrong_answers=['A：把 mind 与 want（接 to do）混淆'],
            error_types=[G], estimated_time=35, tags=['mind doing']),

        mcq('She suggested ____ the meeting until the following Friday.',
            {'A': 'to put off', 'B': 'putting off', 'C': 'put off', 'D': 'puts off'},
            'B',
            'suggest 只能接动名词作宾语（suggest doing），'
            'put off 是「动词 + 副词」短语，动名词形式为 putting off。',
            {'A': 'suggest 后不接不定式。',
             'B': '正确。suggest doing，put 变 putting 后接 off。',
             'C': 'put off 是原形，不能作宾语。',
             'D': 'puts off 是第三人称单数，不能作宾语。'},
            2, PRACTICE, common_wrong_answers=['A：把 suggest 与 hope（接 to do）混淆'],
            error_types=[G], estimated_time=40, tags=['suggest doing', '短语动词']),

        fill('____ (swim) in this river is dangerous because the water runs fast.',
             'Swimming',
             '动名词短语作主语，位于句首；swim 的动名词为 swimming，'
             '注意谓语 is 用单数。',
             2, PRACTICE, common_wrong_answers=['To swim：本句强调一般性活动，习惯上用动名词作主语'],
             error_types=[G], estimated_time=35, tags=['动名词作主语']),

        mcq('It is no use ____ about the exam results now.',
            {'A': 'to worry', 'B': 'worrying', 'C': 'worry', 'D': 'worried'},
            'B',
            'It is no use/good doing sth 是固定句型，真正主语是动名词 worrying，'
            'it 作形式主语。',
            {'A': '该句型中不用不定式。',
             'B': '正确。It is no use doing sth。',
             'C': 'worry 是原形，不能作真正主语。',
             'D': 'worried 是过去式/分词，不能作主语。'},
            2, REVIEW, common_wrong_answers=['A：受 It is important to do 类句型影响'],
            error_types=[G], estimated_time=35, tags=['It is no use doing', '固定句型']),

        mcq('下列句子中【有语法错误】的一句是（判断只接动名词的动词）：',
            {'A': 'The film is worth seeing a second time.',
             'B': 'He denied breaking the window.',
             'C': 'He suggested to hold the meeting earlier.',
             'D': 'Imagine standing on the moon and looking back at the earth.'},
            'C',
            'suggest 只能接动名词作宾语，'
            'C 应改为 He suggested holding the meeting earlier.',
            {'A': '正确。be worth doing 固定搭配。',
             'B': '正确。deny doing 表「否认做过」。',
             'C': '错误（本题答案）。suggest 后应接 doing。',
             'D': '正确。imagine doing。'},
            4, DIAGNOSTIC, common_wrong_answers=['C：把 suggest 与 decide（接 to do）混淆'],
            error_types=[G], estimated_time=45, tags=['suggest doing', '高频易错']),

        mcq('Reading aloud every morning ____ a real difference in pronunciation.',
            {'A': 'make', 'B': 'makes', 'C': 'making', 'D': 'made'},
            'B',
            '动名词短语 Reading aloud every morning 作主语时谓语用单数；'
            'make a difference 是固定搭配，主语为单数用 makes。',
            {'A': 'make 与单数主语不一致。',
             'B': '正确。动名词作主语，谓语用单数。',
             'C': 'making 是非谓语，不能作谓语。',
             'D': 'made 与 every morning 表习惯的语境不符。'},
            3, ASSESSMENT, common_wrong_answers=['A：被主语较长的表象迷惑，没认清动名词短语是单数主语'],
            error_types=[G], estimated_time=40, tags=['动名词作主语', '谓语单数']),
    ],

    # ============================================================ GRAM-0107 动名词与不定式的意义差异（Batch 2）
    'GRAM-0107': [
        mcq('Remember ____ the lights when you leave the lab.',
            {'A': 'to turn off', 'B': 'turning off', 'C': 'turn off', 'D': 'turned off'},
            'A',
            'remember to do 表示「记得去做（还没做）」；remember doing 表示「记得做过（已做）」。'
            '离开实验室时灯还没关，是提醒去做，用 to turn off。',
            {'A': '正确。动作未发生，用 remember to do。',
             'B': 'turning off 表示「记得已经关过灯」，与语境矛盾。',
             'C': 'turn off 是原形，不能作宾语。',
             'D': 'turned off 是过去式/分词，不能作宾语。'},
            2, PRACTICE, common_wrong_answers=['B：没有区分动作是「已发生」还是「未发生」'],
            error_types=[G, 'Misunderstanding'], estimated_time=35, tags=['remember to do', '意义差异']),

        mcq('The teacher asked us to stop ____ and listen to the recording.',
            {'A': 'to talk', 'B': 'talking', 'C': 'talk', 'D': 'talked'},
            'B',
            'stop doing 表示「停止正在做的事」；stop to do 表示「停下来去做另一件事」。'
            '此处是「停止说话，然后听录音」，用 talking。',
            {'A': 'stop to talk 意为「停下来去说话」，与听录音的目的矛盾。',
             'B': '正确。停止正在进行的说话用 stop doing。',
             'C': 'talk 是原形，不能作宾语。',
             'D': 'talked 是过去式/分词，不能作宾语。'},
            2, PRACTICE, common_wrong_answers=['A：把 stop to do 的「另一件事」方向弄反'],
            error_types=[G, 'Misunderstanding'], estimated_time=35, tags=['stop doing', '意义差异']),

        fill('I forgot ____ (bring) my key, so I could not get into the flat.',
             'to bring',
             'forget to do 表示「忘记去做（没做成）」；forget doing 表示「忘记做过」。'
             '由「进不了门」可知钥匙没带，用 to bring。',
             2, PRACTICE, common_wrong_answers=['bringing：forget doing 表示忘了已做过的事，与语境矛盾'],
             error_types=[G, 'Misunderstanding'], estimated_time=35, tags=['forget to do', '意义差异']),

        mcq('The screen is frozen — try ____ it off and on again.',
            {'A': 'to turn', 'B': 'turning', 'C': 'turn', 'D': 'turned'},
            'B',
            'try to do 表示「努力设法做（不一定成功）」；try doing 表示「试着做（看看效果）」。'
            '此处是「试试重启这个办法」，用 turning。',
            {'A': 'try to turn 强调「努力设法」，不是「换个办法试试」。',
             'B': '正确。try doing 表「试着做看效果」。',
             'C': 'turn 是原形，不能作宾语。',
             'D': 'turned 是过去式/分词，不能作宾语。'},
            3, REVIEW, common_wrong_answers=['A：忽略 try to do 与 try doing 的语气差异'],
            error_types=[G, 'Misunderstanding'], estimated_time=40, tags=['try doing', '意义差异']),

        mcq('He regretted ____ so hard when he was young.',
            {'A': 'not to study', 'B': 'not studying', 'C': 'to not study', 'D': 'not study'},
            'B',
            'regret doing 表示「后悔做过（已发生）」；regret to do 表示「遗憾地要告知」。'
            '后悔年轻时没努力学习，动名词否定式为 not studying。',
            {'A': 'regret to do 表「遗憾地要做某事」，用于 regret to tell you 等告知场合。',
             'B': '正确。regret doing 否定式为 not doing。',
             'C': '不定式否定式是 not to do，to not study 语序错误。',
             'D': 'not study 不能作 regret 的宾语。'},
            3, DIAGNOSTIC, common_wrong_answers=['A：混淆 regret to do 与 regret doing 的适用场合'],
            error_types=[G, 'Misunderstanding'], estimated_time=45, tags=['regret doing', '否定形式']),

        mcq('After finishing the grammar notes, she went on ____ the reading exercises.',
            {'A': 'doing', 'B': 'to do', 'C': 'do', 'D': 'done'},
            'B',
            'go on doing 表示「继续做同一件事」；go on to do 表示「接着做另一件事」。'
            '笔记完成后接着做练习，是两件事，用 to do。',
            {'A': 'go on doing 表示继续做笔记本身，与「完成笔记后」矛盾。',
             'B': '正确。接着做另一件事用 go on to do。',
             'C': 'do 是原形，不能作宾语。',
             'D': 'done 是过去分词，不能作宾语。'},
            3, ASSESSMENT, common_wrong_answers=['A：没注意 After finishing 已表明换了任务'],
            error_types=[G, 'Misunderstanding'], estimated_time=40, tags=['go on to do', '意义差异']),
    ],

    # ============================================================ GRAM-0108 现在分词作定语（Batch 2）
    'GRAM-0108': [
        mcq('The boy ____ by the window is waiting for the school bus.',
            {'A': 'stand', 'B': 'stands', 'C': 'standing', 'D': 'stood'},
            'C',
            'the boy 与 stand 是主动关系（男孩站着），且「站」与「等车」同时进行，'
            '用现在分词短语 standing by the window 作后置定语，'
            '相当于 the boy who is standing by the window。',
            {'A': 'stand 是原形，不能作定语。',
             'B': 'stands 是谓语形式，句中已有谓语 is waiting。',
             'C': '正确。主动且进行，用现在分词作定语。',
             'D': 'stood 表被动或完成，与主动关系不符。'},
            2, PRACTICE, common_wrong_answers=['B：没有发现句中已有谓语 is waiting'],
            error_types=[G], estimated_time=35, tags=['现在分词作定语', '后置定语']),

        mcq('Look at the ____ sun; it is a perfect morning for a walk.',
            {'A': 'risen', 'B': 'rising', 'C': 'rise', 'D': 'rose'},
            'B',
            '太阳与「升起」是主动关系且正在进行（正在升起的太阳），'
            '单个现在分词前置作定语：the rising sun。',
            {'A': 'risen 表完成（已升起），不能表达「正在升起」的画面。',
             'B': '正确。主动且进行用 rising。',
             'C': 'rise 是原形，不能作定语。',
             'D': 'rose 是过去式，不能作定语。'},
            2, PRACTICE, common_wrong_answers=['A：混淆 risen（已升起）与 rising（正在升起）'],
            error_types=[G], estimated_time=35, tags=['现在分词作定语', '前置']),

        fill('The ____ (sleep) baby looks like an angel.',
             'sleeping',
             '婴儿与「睡觉」是主动关系，单个分词前置作定语，'
             'sleep 的现在分词为 sleeping（直接加 -ing，双元音后不双写）。',
             1, PRACTICE, common_wrong_answers=['slept：sleep 是状态动词式的主动关系，不用过去分词'],
             error_types=[G], estimated_time=30, tags=['现在分词作定语', '拼写']),

        mcq('Anyone ____ to join the choir can sign up at the office this week.',
            {'A': 'wants', 'B': 'wanted', 'C': 'wanting', 'D': 'is wanting'},
            'C',
            'anyone 与 want 是主动关系，现在分词短语 wanting to join the choir 作后置定语，'
            '相当于 anyone who wants to join the choir。',
            {'A': 'wants 是谓语形式，句中已有谓语 can sign up。',
             'B': 'wanted 表被动，与主动关系不符。',
             'C': '正确。现在分词作后置定语。',
             'D': 'is wanting 是谓语形式且 want 很少用进行时。'},
            3, REVIEW, common_wrong_answers=['B：把主动关系误判成被动'],
            error_types=[G], estimated_time=40, tags=['现在分词作定语', '后置定语']),

        mcq('下列句子中【有语法错误】的一句是（判断现在分词作定语的语态）：',
            {'A': 'The man standing at the gate is our new headmaster.',
             'B': 'The girl singing on the stage is my cousin.',
             'C': 'The truck carrying vegetables left for the market at dawn.',
             'D': 'The question discussing at the meeting yesterday is hard to answer.'},
            'D',
            'question 与 discuss 是被动关系（问题「被讨论」），'
            'D 应改为 The question discussed at the meeting yesterday ...',
            {'A': '正确。man 与 stand 是主动关系。',
             'B': '正确。girl 与 sing 是主动关系。',
             'C': '正确。truck 与 carry 是主动关系。',
             'D': '错误（本题答案）。被动关系误用了现在分词。'},
            4, DIAGNOSTIC, common_wrong_answers=['D：只看形式像定语，没有判断名词与动词的语态关系'],
            error_types=[G], estimated_time=50, tags=['现在分词作定语', '语态', '高频易错']),

        mcq('A road ____ the village to the town will open to traffic next month.',
            {'A': 'leads', 'B': 'led', 'C': 'leading', 'D': 'is led'},
            'C',
            'road 与 lead 是主动关系，且「连接」与「通车」同时成立，'
            '现在分词短语 leading the village to the town 作后置定语。',
            {'A': 'leads 是谓语形式，句中已有谓语 will open。',
             'B': 'led 表过去或被动，均不符合。',
             'C': '正确。主动关系用现在分词作定语。',
             'D': 'is led 是被动谓语，road 与 lead 是主动关系。'},
            3, ASSESSMENT, common_wrong_answers=['A：没有发现句中已有谓语 will open'],
            error_types=[G], estimated_time=40, tags=['现在分词作定语', '后置定语']),
    ],

    # ============================================================ GRAM-0109 过去分词作定语（Batch 2）
    'GRAM-0109': [
        mcq('The ____ cup lay on the floor, but nobody knew who had broken it.',
            {'A': 'breaking', 'B': 'broken', 'C': 'broke', 'D': 'break'},
            'B',
            '杯子与 break 是被动关系（杯子「被」打破），'
            '单个过去分词前置作定语：a broken cup，相当于 the cup which was broken。',
            {'A': 'breaking 表主动进行，杯子不会自己打破自己。',
             'B': '正确。被动关系用过去分词 broken。',
             'C': 'broke 是过去式，不能作定语。',
             'D': 'break 是原形，不能作定语。'},
            1, PRACTICE, common_wrong_answers=['A：混淆 breaking（主动）与 broken（被动）'],
            error_types=[G], estimated_time=30, tags=['过去分词作定语', '被动']),

        mcq('The story ____ by my grandmother last winter was turned into a short play.',
            {'A': 'wrote', 'B': 'writing', 'C': 'written', 'D': 'was written'},
            'C',
            'story 与 write 是被动关系（故事「被」写），'
            '过去分词短语 written by my grandmother 作后置定语，'
            '相当于 the story which was written by ...。',
            {'A': 'wrote 是主动过去式，语态错误。',
             'B': 'writing 表主动，语态错误。',
             'C': '正确。被动关系用过去分词作后置定语。',
             'D': 'was written 是谓语形式，句中已有谓语 was turned。'},
            2, PRACTICE, common_wrong_answers=['D：没有发现句中已有谓语 was turned'],
            error_types=[G], estimated_time=40, tags=['过去分词作定语', '后置定语']),

        fill('We collected the ____ (fall) leaves and used them as mulch for the flowers.',
             'fallen',
             'leaves 与 fall 不表被动，而是表「已经落下」的完成状态，'
             'fall 的过去分词 fallen 作前置定语：the fallen leaves（落下的叶子）。',
             2, PRACTICE, common_wrong_answers=['falling：falling leaves 表「正在落下」，与 collected 的语境不符'],
             error_types=[G], estimated_time=35, tags=['过去分词作定语', '完成含义']),

        mcq('English is a widely ____ language at international conferences.',
            {'A': 'using', 'B': 'used', 'C': 'use', 'D': 'uses'},
            'B',
            'language 与 use 是被动关系（语言「被」使用），'
            '过去分词 used 作前置定语，widely 修饰 used。',
            {'A': 'using 表主动，语言不会自己使用自己。',
             'B': '正确。被动关系用过去分词 used。',
             'C': 'use 是原形，不能作定语。',
             'D': 'uses 是第三人称单数谓语，不能作定语。'},
            2, REVIEW, common_wrong_answers=['A：没有判断 language 与 use 的语态关系'],
            error_types=[G], estimated_time=35, tags=['过去分词作定语', '被动']),

        mcq('下列句子中【有语法错误】的一句是（判断过去分词作定语的语态）：',
            {'A': 'He bought a used car and had it repaired.',
             'B': 'The window broken by the storm has been fixed.',
             'C': 'The fallen leaves covered the path in the park.',
             'D': 'The topic choosing for the debate is climate change.'},
            'D',
            'topic 与 choose 是被动关系（话题「被」选定），'
            'D 应改为 The topic chosen for the debate is climate change.',
            {'A': '正确。used car 与 repaired 均为过去分词作定语或补语。',
             'B': '正确。被动关系用过去分词短语作后置定语。',
             'C': '正确。fallen leaves 表完成状态。',
             'D': '错误（本题答案）。被动关系误用了现在分词 choosing。'},
            3, DIAGNOSTIC, common_wrong_answers=['D：混淆 choosing（主动）与 chosen（被动）'],
            error_types=[G], estimated_time=45, tags=['过去分词作定语', '语态', '高频易错']),

        mcq('The bridge ____ last year connects our town to the highway.',
            {'A': 'built', 'B': 'was built', 'C': 'building', 'D': 'which built'},
            'A',
            'bridge 与 build 是被动关系，过去分词短语 built last year 作后置定语，'
            '相当于 the bridge which was built last year；句中谓语是 connects。',
            {'A': '正确。过去分词作后置定语，表被动与完成。',
             'B': 'was built 是谓语形式，句中已有谓语 connects。',
             'C': 'building 表主动进行，语态错误。',
             'D': 'which built 缺 be 动词，语态也不对。'},
            3, ASSESSMENT, common_wrong_answers=['B：没有发现句中已有谓语 connects'],
            error_types=[G], estimated_time=40, tags=['过去分词作定语', '后置定语']),
    ],

    # ============================================================ GRAM-0114 动名词复合结构与完成式（Batch 3）
    'GRAM-0114': [
        mcq('请用【形容词性物主代词 + -ing】构成主语：\n'
            '____ coming late made the teacher quite angry.',
            {'A': 'He', 'B': 'Him', 'C': 'His', 'D': 'Him\'s'},
            'C',
            '本题明确要求形容词性物主代词，故选 His。His coming late 整体作主语，表示「他迟到这件事」。'
            '所有格形式在正式文体中常见；Him coming late 也可见于实际用法，但不符合本题指定的形式。',
            {'A': 'He 是主格代词，后面不能直接接 coming 构成复合结构作主语。',
             'B': 'Him 是宾格，不符合本题明确要求的物主代词形式；不能据此说所有 him + -ing 都错。',
             'C': '正确。His coming late 构成复合结构作主语。',
             'D': 'Him\'s 不是合格的物主代词形式。'},
            2, PRACTICE, common_wrong_answers=['B：没有按题干要求选择形容词性物主代词；本题不是判定宾格形式一律错误'],
            error_types=[G], estimated_time=35, tags=['动名词复合结构', '物主代词']),

        fill('Would you mind ____ (I) opening the window? It is getting hot in here.',
             'my',
             'my 和 me 都可接受：mind my opening 与 mind me opening 都能表示「介意我开窗」。'
             'my 是所有格形式，常用于较正式的表达；me 是宾格形式。本题没有限定必须用所有格，不能把 me 判错。',
             2, PRACTICE, common_wrong_answers=['I：主格不能直接用于此处的 mind + 代词 + opening 结构'],
             error_types=[G], estimated_time=35, tags=['动名词复合结构', 'mind']),

        fill('请用【现在分词的完成式】填空，明确表示先完成报告再发送：\n'
             '____ (finish) the report ahead of time, she emailed it to the manager.',
             'Having finished',
             'she 是 finish 的动作执行者，本题指定用现在分词的完成式 Having finished 作时间状语，'
             '明确标出完成报告先于发送。这里作状语，应称分词结构，不是作主语或宾语的动名词结构。'
             '一般式 -ing 在一些语境中也能表示先后动作，不能仅凭先后关系断言必须用完成式。',
             3, PRACTICE, common_wrong_answers=['Finished：不能在此处带宾语 the report 表示 she 主动完成；Finishing：不是题干指定的完成式'],
             error_types=[G], estimated_time=40, tags=['having done', '先时']),

        mcq('请选择【现在分词的完成式】，明确标出先前两次未通过的经历：\n'
            '____ the exam twice before, he finally passed it last month.',
            {'A': 'Having failed', 'B': 'Failing', 'C': 'Failed', 'D': 'To fail'},
            'A',
            'Having failed 是题干要求的现在分词完成式，表示 he 主动经历的两次失败发生在 passed 之前。'
            'before 提供先后信息，但并不在所有句子中强制使用完成式；本题的唯一答案由指定形式确定。',
            {'A': '正确。Having failed 是现在分词完成式，明确标出先前的经历。',
             'B': 'Failing 是一般式，不符合本题指定的完成式；不能概括为一般式永远不能表示先后关系。',
             'C': 'Failed 不是现在分词完成式，不能在此处带宾语 the exam 表示 he 主动参加考试却未通过。',
             'D': 'To fail 表目的或将来，与语境矛盾。'},
            3, REVIEW, common_wrong_answers=['B：没有按题干要求识别现在分词的完成式'],
            error_types=[G], estimated_time=40, tags=['having done', 'before']),

        mcq('下列句子中【有语法错误】的一句是（判断复合结构的语格）：',
            {'A': 'Tom\'s winning the prize surprised nobody.',
             'B': 'She is proud of her son\'s passing the exam.',
             'C': 'Having been told many times, he still made the same mistake.',
             'D': 'The delay was caused by he being ill.'},
            'D',
            'D 的 he 是主格，不能在这里直接放在 by 后引出 -ing 分句。'
            '可改为 The delay was caused by his being ill.，也可用 by him being ill。'
            '介词后的这类结构可以用所有格或宾格作逻辑主语，不能把 him being ill 一律判错。',
            {'A': '正确。Tom\'s winning 复合结构作主语。',
             'B': '正确。介词 of 后用 her son\'s passing。',
             'C': '正确。被动先时用 having been done。',
             'D': '错误（本题答案）。此处不能用主格 he；his being ill 和 him being ill 都可接受。'},
            4, DIAGNOSTIC, common_wrong_answers=['D：误用主格 he；不要把可接受的宾格 him 也判作错误'],
            error_types=[G], estimated_time=45, tags=['复合结构', '所有格', '高频易错']),

        fill('The coach spoke highly of ____ (they) training twice a day.',
             'their',
             'their 和 them 都可接受。of their training 与 of them training 都能表达「赞扬他们每天训练两次这件事」。'
             'their 是所有格形式，them 是宾格形式；本题未限制语体或要求必须用所有格。',
             3, ASSESSMENT, common_wrong_answers=['they：主格不能在这里直接放在 of 后引出 training 结构'],
             error_types=[G], estimated_time=40, tags=['动名词复合结构', '介词宾语']),
    ],
}

# These revisions keep the locked list positions/IDs, but require a fresh review.
# NEEDS_REVIEW deliberately bypasses build_qb's historical STRUCTURE_OK waiver.
for _kid, _positions in {'GRAM-0110': (5,), 'GRAM-0113': (0,), 'GRAM-0114': (0, 1, 2, 3, 4, 5)}.items():
    for _position in _positions:
        QUESTIONS[_kid][_position]['version'] = 'QB v1.1-explain-first'
        QUESTIONS[_kid][_position]['verification_status'] = 'NEEDS_REVIEW'

# The constructors do not yet expose accepted_answers; existing runtime graders do.
QUESTIONS['GRAM-0114'][1]['accepted_answers'] = ['my', 'me']
QUESTIONS['GRAM-0114'][5]['accepted_answers'] = ['their', 'them']
