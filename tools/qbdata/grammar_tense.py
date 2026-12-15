# -*- coding: utf-8 -*-
"""
qbdata/grammar_tense.py — 时态 / 语态簇题库（Batch 1 · P0）

覆盖知识点：
  GRAM-0004 时态判断·时间轴与标志词
  GRAM-0005 一般现在时与一般过去时
  GRAM-0006 现在进行时与过去进行时（Batch 2 · P1 补充）
  GRAM-0007 现在完成时
  GRAM-0008 过去完成时（Batch 2 · P1 补充）
  GRAM-0010 时态混合判断流程
  GRAM-0011 被动语态构成与主被动判断
  GRAM-0012 完成时被动与情态被动（Batch 2 · P1 补充）
"""
from _common import (mcq, fill, LEARN, PRACTICE, REVIEW, ASSESSMENT,
                     DIAGNOSTIC, REMEDIATION, EXAM_SIM)

G = 'Grammar'

QUESTIONS = {

    # ============================================================ GRAM-0004 时间轴与标志词
    'GRAM-0004': [
        mcq('He ____ in this city since 2010.',
            {'A': 'lives', 'B': 'lived', 'C': 'has lived', 'D': 'is living'},
            'C',
            'since + 时间点 是现在完成时的标志词，表示动作从过去持续到现在。',
            {'A': 'lives 无法体现「从 2010 年持续至今」。',
             'B': 'lived 表已结束的过去，与 since 矛盾。',
             'C': '正确。since 是现在完成时的标志词。',
             'D': 'is living 只表当前状态，不能与 since 连用。'},
            2, LEARN, common_wrong_answers=['A：只看到「他现在住在这里」就选一般现在时，忽略 since 的持续含义'],
            error_types=[G], estimated_time=40, tags=['since', '现在完成时']),

        mcq('By the end of last year, he ____ over twenty novels.（请选择用动词形式明确呈现“截至该过去参照点已经完成”的选项。）',
            {'A': 'wrote', 'B': 'has written', 'C': 'had written', 'D': 'writes'},
            'C',
            '本题按“截至去年年底已经完成二十多部小说”的回看视角选择 had written。by 指定截止点，过去完成时把完成情况与这个过去参照点联系起来；不能把所有含 by 的句子一律套成过去完成时。',
            {'A': 'wrote 可叙述过去的写作事件；本题要求用动词形式明确呈现截至过去参照点的已完成情况，had written 更符合这一目标。',
             'B': 'has written 的参照点是现在，与 last year 矛盾。',
             'C': '正确。had written 明确呈现截至去年年底的已完成情况。',
             'D': 'writes 与过去时间矛盾。'},
            2, LEARN, common_wrong_answers=['B：看到「已经写完」就选现在完成时，忽略参照点是过去的去年年底'],
            error_types=[G], estimated_time=45, tags=['by + 过去时间', '过去完成时']),

        fill('So far, we ____ (finish) three projects.',
             'have finished',
             'so far（到目前为止）是现在完成时的标志词，参照点是现在。',
             3, PRACTICE, common_wrong_answers=['finished：忽略 so far 要求现在完成时'],
             error_types=[G], estimated_time=40, tags=['so far', '现在完成时']),

        mcq('Over the past five years, the city ____ greatly.',
            {'A': 'changes', 'B': 'changed', 'C': 'has changed', 'D': 'is changing'},
            'C',
            'over the past / last + 时间段 表示「在过去若干年中一直」，是现在完成时的标志。',
            {'A': 'changes 与「过去五年」的时间范围不符。',
             'B': 'changed 无法体现与现在的关联。',
             'C': '正确。over the past + 时间段 → 现在完成时。',
             'D': 'is changing 只表当前正在变化。'},
            3, PRACTICE, common_wrong_answers=['B：看到 past 就选过去时，忽略 over the past 的持续含义'],
            error_types=[G], estimated_time=45, tags=['over the past', '现在完成时']),

        mcq('想明确表达“我到车站时，火车在这之前已经离开”：When I got to the station, the train ____. 哪个选项用动词形式明确呈现“离开早于到达”？',
            {'A': 'leaves', 'B': 'left', 'C': 'had left', 'D': 'has left'},
            'C',
            '题目明确要求把离站呈现为到达前已完成。got 提供过去参照点，had left 用过去完成时明确表示更早的离站，所以选 C。原来没有这一意图限制的句子可填 left 或 had left，表达重点不同。',
            {'A': 'leaves 与过去语境矛盾。',
             'B': 'left 是一般过去时，可在不同叙述中成立；与 when got 连用常表示到达时或紧接着离站。它本身没有像 had left 一样明确编码“到达前已离开”，不符合本题指定表达目标，不能笼统判为语法错误。',
             'C': '正确。had left 以 got 为参照，明确呈现到达前已完成的离站。',
             'D': 'has left 的参照点是现在。'},
            3, PRACTICE, common_wrong_answers=['B：忽略题目要求用形式明确呈现“到达前已离开”，误把可用于另一叙述的 left 当作本题目标'],
            error_types=[G, 'Logic'], estimated_time=45, tags=['过去的过去', '过去完成时']),

        fill('用现在完成时表示截至现在的观影经历：I ____ (see) this film twice, so I do not want to watch it again.',
             'have seen',
             '本题指定练习现在完成时，用 have seen 表示截至现在看过两次的经历，并联系现在不想再看的决定。twice 本身不强制完成时；在另一种叙述方式下 saw 也可成立，不能笼统判为语法错误。',
             3, REVIEW, common_wrong_answers=['saw：没有按本题指定的现在完成时作答；这不等于 saw 在所有相似语境中都不合语法'],
             error_types=[G], estimated_time=40, tags=['经历', '现在完成时']),

        mcq('下列句子中【有语法错误】的一句是（判断 for 与 since 的搭配）：',
            {'A': 'He has lived here since 2015.',
             'B': 'He has lived here since five years.',
             'C': 'He has lived here for five years.',
             'D': 'I have known him for ten years.'},
            'B',
            'since 后面接【时间点】（since 2015 / since last year），for 后面接【时间段】（for five years）。'
            'B 把时间段 five years 放在 since 后面，属典型错误。',
            {'A': '正确。since + 时间点。',
             'B': '错误（本题答案）。five years 是时间段，应用 for。',
             'C': '正确。for + 时间段。',
             'D': '正确。for + 时间段。'},
            4, DIAGNOSTIC, common_wrong_answers=['B：只记住「since 和 for 都表持续」，没有区分时间点与时间段'],
            error_types=[G], estimated_time=50, tags=['since/for', '高频易错']),

        mcq('It is the third time that he ____ late this week.',
            {'A': 'is', 'B': 'was', 'C': 'has been', 'D': 'had been'},
            'C',
            'It is the + 序数词 + time + that ... 是固定结构，从句用现在完成时。'
            '若主句是 It was，则从句用过去完成时。',
            {'A': 'is 不适用于该固定结构。',
             'B': 'was 不适用于该固定结构。',
             'C': '正确。It is the ... time that + 现在完成时。',
             'D': 'had been 只用于 It was the ... time that 的结构。'},
            4, EXAM_SIM, common_wrong_answers=['A：按一般现在时处理，不知道这是固定句型'],
            error_types=[G], estimated_time=50, tags=['It is the ... time that', '固定句型']),
    ],

    # ============================================================ GRAM-0005 一般现在时与一般过去时
    'GRAM-0005': [
        mcq('He ____ to school by bike every day.',
            {'A': 'go', 'B': 'goes', 'C': 'went', 'D': 'is going'},
            'B',
            'every day 表习惯性动作，用一般现在时；主语 He 是第三人称单数，谓语加 -es → goes。',
            {'A': 'go 未与第三人称单数主语保持一致。',
             'B': '正确。习惯性动作 + 三单。',
             'C': 'went 与 every day 矛盾。',
             'D': 'is going 表当前正在，与 every day 矛盾。'},
            1, LEARN, common_wrong_answers=['A：忽略主谓一致'],
            error_types=[G, 'Carelessness'], estimated_time=30, tags=['一般现在时', '主谓一致']),

        mcq('The teacher told us that the earth ____ around the sun.',
            {'A': 'moved', 'B': 'moves', 'C': 'had moved', 'D': 'was moving'},
            'B',
            '客观真理、自然规律永远用一般现在时，即使主句是过去时 told。这是时态一致原则的例外。',
            {'A': 'moved 把客观真理误改为过去时。',
             'B': '正确。客观真理用一般现在时。',
             'C': 'had moved 同样违反客观真理规则。',
             'D': 'was moving 表过去正在进行，不成立。'},
            2, LEARN, common_wrong_answers=['A：机械套用「主句过去、从句也过去」的时态一致原则'],
            error_types=[G, 'Logic'], estimated_time=45, tags=['客观真理', '时态一致例外']),

        fill('She ____ (be) a teacher when she was twenty-five.',
             'was',
             'when she was twenty-five 是明确的过去时间，用一般过去时 was。',
             2, PRACTICE, common_wrong_answers=['is：与 was twenty-five 的过去时间矛盾'],
             error_types=[G], estimated_time=35, tags=['一般过去时']),

        mcq('He said he ____ to Beijing last year.',
            {'A': 'goes', 'B': 'went', 'C': 'has gone', 'D': 'had gone'},
            'B',
            '宾语从句中有明确的过去时间状语 last year，用一般过去时 went。'
            '注意此处不用过去完成时，因为 last year 是明确的时间点，不强调先后。',
            {'A': 'goes 与 last year 矛盾。',
             'B': '正确。有明确过去时间状语用一般过去时。',
             'C': 'has gone 的参照点是现在。',
             'D': 'had gone 强调「过去的过去」，此处 last year 已是明确时间点，无需再提前。'},
            3, PRACTICE, common_wrong_answers=['D：看到「主句是 said」就一律把从句改成过去完成时'],
            error_types=[G], estimated_time=45, tags=['宾语从句时态', '明确时间状语']),

        fill('Light ____ (travel) faster than sound.',
             'travels',
             '客观真理用一般现在时；主语 Light 是不可数名词，视为第三人称单数，谓语用 travels。',
             3, PRACTICE, common_wrong_answers=['traveled：把客观真理误改为过去时'],
             error_types=[G], estimated_time=40, tags=['客观真理', '主谓一致']),

        mcq('I ____ my homework yesterday evening.',
            {'A': 'do', 'B': 'did', 'C': 'have done', 'D': 'am doing'},
            'B',
            'yesterday evening 是明确的过去时间状语，用一般过去时 did。',
            {'A': 'do 与过去时间矛盾。',
             'B': '正确。明确过去时间 → 一般过去时。',
             'C': 'have done 不能与 yesterday evening 这类明确过去时间连用。',
             'D': 'am doing 与过去时间矛盾。'},
            2, REVIEW, common_wrong_answers=['C：看到「已经做完」就选现在完成时，忽略明确过去时间状语'],
            error_types=[G], estimated_time=35, tags=['明确过去时间', '现在完成时禁忌']),

        mcq('下列句子中【有语法错误】的一句是（判断客观真理的时态）：',
            {'A': 'Our teacher told us that water boils at 100°C.',
             'B': 'Our teacher told us that water boiled at 100°C.',
             'C': 'He said he was busy that day.',
             'D': 'She often goes to the library after class.'},
            'B',
            'B 把客观真理误改为过去时。水的沸点是自然规律，必须用一般现在时 boils，'
            '不受主句 told 的过去时影响。',
            {'A': '正确。客观真理用一般现在时。',
             'B': '错误（本题答案）。客观真理不能改为过去时。',
             'C': '正确。表当时的状态，用过去时。',
             'D': '正确。often 表习惯，用一般现在时。'},
            3, DIAGNOSTIC, common_wrong_answers=['B：认为从句必须与主句时态一致'],
            error_types=[G, 'Logic'], estimated_time=50, tags=['客观真理', '高频易错']),

        mcq('Whenever I ____ him, he is always reading in his study.',
            {'A': 'see', 'B': 'saw', 'C': 'will see', 'D': 'have seen'},
            'A',
            'whenever 表「每当」，描述一贯的情形，用一般现在时；主句 he is always reading 也是一般现在时，前后一致。',
            {'A': '正确。whenever + 一般现在时表习惯性动作。',
             'B': 'saw 与主句 is always reading 的现在时不一致。',
             'C': 'whenever 从句不能用 will。',
             'D': 'have seen 无法表达「每当」的一贯性。'},
            4, EXAM_SIM, common_wrong_answers=['B：看到「我见到他」就按过去处理，忽略 whenever 的习惯含义'],
            error_types=[G], estimated_time=45, tags=['whenever', '习惯动作']),
    ],

    # ============================================================ GRAM-0007 现在完成时
    'GRAM-0007': [
        mcq('I ____ in this city for ten years.',
            {'A': 'live', 'B': 'lived', 'C': 'have lived', 'D': 'am living'},
            'C',
            'for + 时间段 表示动作持续到现在，用现在完成时 have lived。',
            {'A': 'live 无法体现「已持续十年」。',
             'B': 'lived 表已结束的过去。',
             'C': '正确。for + 时间段 → 现在完成时。',
             'D': 'am living 只表当前状态。'},
            2, LEARN, common_wrong_answers=['A：忽略 for ten years 的持续含义'],
            error_types=[G], estimated_time=40, tags=['for + 时间段']),

        mcq('He ____ to Beijing twice.',
            {'A': 'goes', 'B': 'went', 'C': 'has been', 'D': 'has gone'},
            'C',
            'have/has been to 表示「去过（已回来）」，可与 twice 等次数连用表经历。'
            'have/has gone to 表示「去了（还没回来）」，不能与次数连用。',
            {'A': 'goes 无法表达经历次数。',
             'B': 'went 无法与 twice 搭配表达截至目前的经历。',
             'C': '正确。have been to + 次数，表经历。',
             'D': 'has gone to 表示人已去未回，不能说「去过两次」。'},
            2, LEARN, common_wrong_answers=['D：混淆 have been to 与 have gone to'],
            error_types=[G, 'Misunderstanding'], estimated_time=45, tags=['have been to / have gone to']),

        mcq('Where is Tom? He ____ to the library.',
            {'A': 'has been', 'B': 'has gone', 'C': 'went', 'D': 'goes'},
            'B',
            '「人不在，去图书馆了（还没回来）」用 has gone to。'
            '若用 has been to，则表示他去过又回来了，与「Where is Tom?」矛盾。',
            {'A': 'has been to 表去过已回来，无法解释「他现在不在」。',
             'B': '正确。has gone to 表去了未回。',
             'C': 'went 无法与「Where is Tom?」的现在时语境衔接。',
             'D': 'goes 表习惯，句意不通。'},
            3, PRACTICE, common_wrong_answers=['A：忽略上下文「人不在」这一关键信息'],
            error_types=[G, 'Logic'], estimated_time=45, tags=['have gone to', '语境判断']),

        fill('I ____ (not see) him since last week.',
             'have not seen',
             'since last week 是现在完成时的标志；否定式在 have 后加 not，'
             '缩略形式为 haven\'t seen。',
             3, PRACTICE, common_wrong_answers=['did not see：忽略 since 要求现在完成时'],
             error_types=[G], estimated_time=45, tags=['since', '否定式']),

        mcq('下列句子中【有语法错误】的一句是（判断现在完成时的使用条件）：',
            {'A': 'I have finished my homework.',
             'B': 'I have finished my homework yesterday.',
             'C': 'I finished my homework yesterday.',
             'D': 'I have just finished my homework.'},
            'B',
            '现在完成时不能与明确的过去时间状语（yesterday / last year / in 1990）连用，'
            '因为它强调与现在的关联，而明确过去时间会把动作锁定在过去。'
            'B 应改为 I finished my homework yesterday.',
            {'A': '正确。无明确过去时间，可用现在完成时。',
             'B': '错误（本题答案）。现在完成时不能与 yesterday 连用。',
             'C': '正确。有明确过去时间用一般过去时。',
             'D': '正确。just 是现在完成时的常用标志词。'},
            3, PRACTICE, common_wrong_answers=['B：把中文「我已经做完作业了」直译，再补上「昨天」'],
            error_types=[G], estimated_time=50, tags=['明确过去时间禁忌', '高频易错']),

        mcq('How long ____ you ____ this bike?',
            {'A': 'did; buy', 'B': 'have; bought', 'C': 'have; had', 'D': 'do; have'},
            'C',
            'how long 询问持续时间，要求使用延续性动词。buy 是终止性动词，不能与 how long 连用，'
            '须换成延续性的 have（had）。',
            {'A': 'did; buy 既不符合 how long 的要求，buy 也不能表持续。',
             'B': 'have; bought 中 bought 是终止性动词，不能与 how long 连用。',
             'C': '正确。had 是 buy 的延续性替代。',
             'D': 'do; have 时态不成立。'},
            3, REVIEW, common_wrong_answers=['B：只检查了时态，没有检查动词的延续性'],
            error_types=[G], estimated_time=55, tags=['延续性动词', '终止性动词', '高频易错']),

        mcq('下列句子中【有语法错误】的一句是（判断延续性动词）：',
            {'A': 'He has been in the army for three years.',
             'B': 'He has joined the army for three years.',
             'C': 'He joined the army three years ago.',
             'D': 'It is three years since he joined the army.'},
            'B',
            'join 是终止性动词，表示「加入」这一瞬间动作，不能与 for three years 这类时间段连用。'
            'B 应改为 He has been in the army for three years.',
            {'A': '正确。be in 是延续性表达。',
             'B': '错误（本题答案）。join 为终止性动词。',
             'C': '正确。ago 表过去时间点，用一般过去时。',
             'D': '正确。since + 过去时间点，主句用现在时。'},
            4, DIAGNOSTIC, common_wrong_answers=['B：只关注「for + 时间段」的搭配，忽略了动词本身的延续性'],
            error_types=[G], estimated_time=55, tags=['终止性动词', '高频易错']),

        fill('It is the first time that I ____ (be) to this beautiful city.',
             'have been',
             'It is the first time that ... 是固定句型，从句用现在完成时。'
             '此处 have been to 表「到过」。',
             4, EXAM_SIM, common_wrong_answers=['was：该固定句型要求现在完成时；am：不符合句型要求'],
             error_types=[G], estimated_time=50, tags=['固定句型', 'have been to']),
    ],

    # ============================================================ GRAM-0010 时态混合判断流程
    'GRAM-0010': [
        mcq('时态混合判断流程的【第一步】是：',
            {'A': '凭第一感觉选择最顺口的时态',
             'B': '划出所有时间状语与过去锚点',
             'C': '检查主谓一致',
             'D': '判断句子长短'},
            'B',
            '第一步必须把时间状语（last year / since / by the time / so far）与语篇中的过去锚点全部划出来，'
            '时间轴确定之后，时态才有判断依据。凭语感选时态是最主要的失分原因。',
            {'A': '凭语感是失分的根源，尤其在多个时间状语并存时。',
             'B': '正确。先划时间状语与锚点，才能定位时间轴。',
             'C': '主谓一致是第二步之后的事，与时间轴无关。',
             'D': '句子长短与时间判断无关。'},
            3, LEARN, common_wrong_answers=['A：跳过划时间状语直接凭语感作答'],
            error_types=[G, 'Strategy'], estimated_time=40, tags=['解题流程']),

        fill('When he ____ (arrive) at the airport, the plane had already taken off.',
             'arrived',
             '主句用 had already taken off（过去完成时）说明飞机起飞在前，'
             '因此「他到机场」是较晚的过去动作，用一般过去时 arrived。',
             3, LEARN, common_wrong_answers=['had arrived：颠倒了两个动作的先后关系'],
             error_types=[G, 'Logic'], estimated_time=50, tags=['动作先后', '过去完成时']),

        mcq('I ____ TV when the telephone rang.',
            {'A': 'watched', 'B': 'was watching', 'C': 'have watched', 'D': 'watch'},
            'B',
            'when 引导的从句用一般过去时表示「突然发生」，主句用过去进行时表示「当时正在进行」，'
            '构成「正在进行 + 突然打断」的经典搭配。',
            {'A': 'watched 无法体现「正在看」的持续状态。',
             'B': '正确。过去进行时 + when + 一般过去时。',
             'C': 'have watched 与过去语境不符。',
             'D': 'watch 与 rang 的过去时不一致。'},
            3, PRACTICE, common_wrong_answers=['A：只注意两个动作都在过去，忽略「正在」与「突然」的关系'],
            error_types=[G], estimated_time=45, tags=['过去进行时', 'when 打断']),

        fill('By the time he got home, his wife ____ (cook) dinner.',
             'had cooked',
             'by the time + 过去时间点，表示「到那时为止已经完成」，用过去完成时 had cooked。',
             4, PRACTICE, common_wrong_answers=['cooked：未体现「在他到家之前就已完成」的先后关系'],
             error_types=[G, 'Logic'], estimated_time=50, tags=['by the time', '过去完成时']),

        mcq('He said that he ____ the book two days before.',
            {'A': 'reads', 'B': 'read', 'C': 'has read', 'D': 'had read'},
            'D',
            '主句 said 是过去时，从句中 two days before 指向「过去的过去」，'
            '需用过去完成时 had read。',
            {'A': 'reads 与整个过去语境矛盾。',
             'B': 'read 无法体现「在他说之前就已经读完」。',
             'C': 'has read 的参照点是现在。',
             'D': '正确。过去完成时表「过去的过去」。'},
            4, PRACTICE, common_wrong_answers=['B：忽略 two days before 所指向的「过去的过去」'],
            error_types=[G], estimated_time=50, tags=['间接引语', '过去完成时']),

        mcq('While I ____ my homework, my sister was listening to music.',
            {'A': 'did', 'B': 'was doing', 'C': 'have done', 'D': 'do'},
            'B',
            'while 强调两个动作同时进行，前后都用过去进行时：was doing ... was listening。',
            {'A': 'did 无法体现「同时进行」的持续状态。',
             'B': '正确。while + 过去进行时。',
             'C': 'have done 与过去语境不符。',
             'D': 'do 与 was listening 不一致。'},
            3, REVIEW, common_wrong_answers=['A：忽略 while 强调同时进行这一特征'],
            error_types=[G], estimated_time=45, tags=['while', '过去进行时']),

        mcq('下列句子中【有语法错误】的一句是（判断动作先后关系）：',
            {'A': 'When I arrived, he had already left.',
             'B': 'When I arrived, he already left.',
             'C': 'By the time we got there, the film had begun.',
             'D': 'I was reading when he came in.'},
            'B',
            'B 用 already 提示「在我到达之前就已经离开」，属「过去的过去」，'
            '应用过去完成时 had already left。',
            {'A': '正确。had left 表先于 arrived。',
             'B': '错误（本题答案）。缺少过去完成时。',
             'C': '正确。by the time + 过去完成时。',
             'D': '正确。过去进行时 + when 一般过去时。'},
            4, DIAGNOSTIC, common_wrong_answers=['B：只看到「都是过去」就都用一般过去时'],
            error_types=[G, 'Logic'], estimated_time=50, tags=['动作先后', '高频易错']),

        fill('So far this term, we ____ (learn) over five hundred new words.',
             'have learned',
             'so far（到目前为止）是现在完成时的标志词，参照点为现在。',
             4, EXAM_SIM, common_wrong_answers=['learned：忽略 so far 要求现在完成时'],
             error_types=[G], estimated_time=45, tags=['so far', '综合']),
    ],

    # ============================================================ GRAM-0011 被动语态
    'GRAM-0011': [
        mcq('The bridge ____ in 1990.',
            {'A': 'built', 'B': 'was built', 'C': 'has built', 'D': 'is building'},
            'B',
            'the bridge 与 build 是被动关系（桥被建造），且时间是 1990（过去），'
            '故用一般过去时的被动语态 was built。',
            {'A': 'built 缺少 be 动词，不能构成被动。',
             'B': '正确。过去被动语态。',
             'C': 'has built 是主动形式，且时态不符。',
             'D': 'is building 是主动形式且时态不符。'},
            2, LEARN, common_wrong_answers=['A：只想着「1990 年建」，漏掉了被动语态的 be'],
            error_types=[G], estimated_time=40, tags=['被动语态', 'be + done']),

        mcq('English ____ all over the world.',
            {'A': 'speaks', 'B': 'is spoken', 'C': 'spoke', 'D': 'is speaking'},
            'B',
            'English 与 speak 是被动关系（英语被说），用一般现在时的被动语态 is spoken。',
            {'A': 'speaks 是主动形式，成了「英语说别人」。',
             'B': '正确。一般现在时被动语态。',
             'C': 'spoke 主动且时态不符。',
             'D': 'is speaking 是主动进行，不成立。'},
            2, LEARN, common_wrong_answers=['A：忽略英语是被说的对象'],
            error_types=[G], estimated_time=35, tags=['被动语态', '一般现在时']),

        fill('The problem ____ (solve) by the experts last week.',
             'was solved',
             'the problem 与 solve 是被动关系，且 last week 表过去，'
             '故用一般过去时的被动语态 was solved。',
             3, PRACTICE, common_wrong_answers=['solved：漏掉 be 动词；has been solved：与 last week 冲突'],
             error_types=[G], estimated_time=45, tags=['被动语态', '过去时']),

        mcq('下列句子中【有语法错误】的一句是（判断不及物动词）：',
            {'A': 'The accident was happened last night.',
             'B': 'The accident happened last night.',
             'C': 'The meeting will be held tomorrow.',
             'D': 'The book was written by him.'},
            'A',
            'happen 是不及物动词，没有被动语态。A 应改为 The accident happened last night.',
            {'A': '错误（本题答案）。happen 为不及物动词，无被动。',
             'B': '正确。不及物动词用主动形式。',
             'C': '正确。hold 及物，可用被动。',
             'D': '正确。write 及物，可用被动。'},
            3, PRACTICE, common_wrong_answers=['A：以为「事故发生了」就是「被发生」'],
            error_types=[G], estimated_time=50, tags=['不及物动词无被动', '高频易错']),

        mcq('The new hospital ____ by the end of next year.',
            {'A': 'will build', 'B': 'will be built', 'C': 'is built', 'D': 'builds'},
            'B',
            'the hospital 与 build 是被动关系，且 by the end of next year 表将来，'
            '故用一般将来时的被动语态 will be built。',
            {'A': 'will build 是主动形式。',
             'B': '正确。将来被动语态 will be done。',
             'C': 'is built 时态不符。',
             'D': 'builds 主动且时态不符。'},
            4, PRACTICE, common_wrong_answers=['A：忽略医院是被建造的一方'],
            error_types=[G], estimated_time=45, tags=['将来被动']),

        fill('The classroom ____ (clean) already, so you can use it now.',
             'has been cleaned',
             'already 与「现在可以使用」的语境表明动作已完成且影响现在，'
             '用现在完成时的被动语态 has been cleaned。',
             3, REVIEW, common_wrong_answers=['cleaned：漏掉 be；has cleaned：漏掉被动'],
             error_types=[G], estimated_time=50, tags=['现在完成时被动']),

        mcq('下列句子中【有语法错误】的一句是（判断被动语态的构成）：',
            {'A': 'The window was broken by the boy.',
             'B': 'The window broken by the boy yesterday.',
             'C': 'The window was broken yesterday.',
             'D': 'The window has been broken.'},
            'B',
            'B 漏掉了 be 动词：被动语态必须由 be + done 构成，broken 单独出现只是过去分词，'
            '不能作谓语。应改为 The window was broken by the boy yesterday.',
            {'A': '正确。was + broken 构成被动。',
             'B': '错误（本题答案）。缺 be 动词。',
             'C': '正确。省略 by 短语不影响被动成立。',
             'D': '正确。has been + broken 构成现在完成时被动。'},
            4, DIAGNOSTIC, common_wrong_answers=['B：把过去分词误当成谓语动词'],
            error_types=[G], estimated_time=50, tags=['被动语态构成', '高频易错']),

        mcq('He ____ to work in the countryside last year.',
            {'A': 'sent', 'B': 'was sent', 'C': 'has sent', 'D': 'is sending'},
            'B',
            'he 与 send 是被动关系（他被派往农村），且 last year 表过去，'
            '故用一般过去时的被动语态 was sent。',
            {'A': 'sent 是主动形式，成了「他派别人」。',
             'B': '正确。过去被动语态。',
             'C': 'has sent 主动且时态不符。',
             'D': 'is sending 主动且时态不符。'},
            4, EXAM_SIM, common_wrong_answers=['A：没有判断主语 he 是被派送的一方'],
            error_types=[G], estimated_time=45, tags=['被动语态', '主被动判断']),
    ],

    # ============================================================ GRAM-0006 现在进行时与过去进行时（Batch 2）
    'GRAM-0006': [
        mcq('Listen! Someone ____ the violin in the music room.',
            {'A': 'plays', 'B': 'played', 'C': 'is playing', 'D': 'is played'},
            'C',
            'Listen! 提示动作此刻正在进行，用现在进行时 is playing；'
            'someone 与 play 是主动关系，不需要被动。',
            {'A': 'plays 是一般现在时，与 Listen! 提示的「此刻正在」不符。',
             'B': 'played 是过去时，与现在场景矛盾。',
             'C': '正确。此刻正在进行的动作用现在进行时。',
             'D': 'is played 是被动形式，someone 与 play 是主动关系。'},
            2, PRACTICE, common_wrong_answers=['A：忽略 Listen! 这类进行时标志词'],
            error_types=[G], estimated_time=35, tags=['现在进行时', 'Listen!']),

        mcq('I ____ dinner when the doorbell rang.',
            {'A': 'cooked', 'B': 'was cooking', 'C': 'have cooked', 'D': 'had cooked'},
            'B',
            '过去进行时 + when + 一般过去时：正在进行的做饭（长动作）被门铃（短动作）打断，'
            '主句用过去进行时 was cooking。',
            {'A': 'cooked 无法体现「正在做饭时被打断」。',
             'B': '正确。长动作被打断，用过去进行时。',
             'C': 'have cooked 是现在完成时，与过去的 when 从句矛盾。',
             'D': 'had cooked 表示「打铃之前已做完」，与句意相反。'},
            2, PRACTICE, common_wrong_answers=['A：没分清「做了饭」和「正在做饭时被打断」'],
            error_types=[G], estimated_time=40, tags=['过去进行时', 'when 打断']),

        fill('Hurry up! The bus ____ (come), or we will miss it.',
             'is coming',
             'come 是位移动词，其现在进行时可表按计划即将发生的动作；'
             '由 Hurry up 可知车马上到，用 is coming。',
             2, PRACTICE, common_wrong_answers=['comes：忽略位移动词进行时表将来的用法'],
             error_types=[G], estimated_time=35, tags=['位移动词', '进行时表将来']),

        fill('Look! The workers ____ (repair) the bridge, so we have to take another road.',
             'are repairing',
             'Look! 与「必须绕路」的语境表明动作此刻正在进行，'
             '主语 the workers 是复数，用 are repairing。',
             2, REVIEW, common_wrong_answers=['repaired：忽略 Look! 提示的此刻场景'],
             error_types=[G], estimated_time=35, tags=['现在进行时', '复数主语']),

        mcq('下列句子中【有语法错误】的一句是（判断状态动词）：',
            {'A': 'She was doing her homework when her mother came in.',
             'B': 'They were watching TV from eight to ten last night.',
             'C': 'I was seeing an old friend in the street yesterday.',
             'D': 'It was raining hard when school was over.'},
            'C',
            'see 表「看见」是状态动词，通常不用于进行时，'
            'C 应改为 I saw an old friend in the street yesterday.',
            {'A': '正确。长动作 do homework 被短动作 came in 打断。',
             'B': '正确。from eight to ten last night 表过去一段时间的持续。',
             'C': '错误（本题答案）。状态动词 see 不用进行时。',
             'D': '正确。raining 表过去某时正在持续。'},
            4, DIAGNOSTIC, common_wrong_answers=['C：以为所有动词都能用于进行时'],
            error_types=[G], estimated_time=50, tags=['状态动词', '高频易错']),

        mcq('— I called you at seven yesterday evening, but nobody answered.\n'
            '— Sorry, I ____ a walk with my grandfather by the river.',
            {'A': 'took', 'B': 'take', 'C': 'was taking', 'D': 'had taken'},
            'C',
            '「昨晚七点你打电话时」是过去的时间点，当时正在散步，'
            '用过去进行时 was taking；had taken 表示已经散完步，与「没人接电话」矛盾。',
            {'A': 'took 只表发生过，无法体现「当时正在进行」。',
             'B': 'take 与昨晚的时间点矛盾。',
             'C': '正确。过去某时刻正在进行的动作用过去进行时。',
             'D': 'had taken 表示动作已完成，与语境矛盾。'},
            3, ASSESSMENT, common_wrong_answers=['D：看到「过去之前」就选过去完成时，忽略「正在做」的含义'],
            error_types=[G], estimated_time=45, tags=['过去进行时', '语境判断']),
    ],

    # ============================================================ GRAM-0008 过去完成时（Batch 2）
    'GRAM-0008': [
        mcq('By the time we reached the cinema, the film ____ for ten minutes.',
            {'A': 'began', 'B': 'has begun', 'C': 'had been on', 'D': 'was beginning'},
            'C',
            'by the time + 过去时是过去参照点，「已上映十分钟」是延续状态，'
            '用过去完成时 had been on；begin 是瞬间动词，不能与 for ten minutes 连用。',
            {'A': 'began 是瞬间动作，不能与 for ten minutes 连用。',
             'B': 'has begun 参照点是现在，与 reached（过去）矛盾。',
             'C': '正确。过去的过去 + 延续状态用 had been on。',
             'D': 'was beginning 无法表达「已经开演十分钟」。'},
            3, PRACTICE, common_wrong_answers=['A：忽略瞬间动词不能接 for 时间段'],
            error_types=[G], estimated_time=45, tags=['过去完成时', 'by the time']),

        mcq('本题要求使用完成时形式，明确表示“在过去那次告诉我之前，已经看过两遍”的关系。选择符合这一表达要求的形式：\nHe told me that he ____ that film twice before.',
            {'A': 'saw', 'B': 'had seen', 'C': 'has seen', 'D': 'would see'},
            'B',
            '本题把 told 的过去时刻作为参照，且明确要求用完成时形式表现更早完成的观看，故用 had seen。时间方向是先看过两遍，再告诉我。这里的选词依据是本题指定的观察关系，不是“只要主句有 told，所有从句都必须后移”的机械规则。',
            {'A': 'saw 是一般过去时；在其他语境中可叙述先前观看，但不符合本题明确要求的完成时形式。', 'B': 'had seen 表示到那个过去参照点之前已看过，符合题目要求。', 'C': 'has seen 是现在完成时，不符合本题以过去转述时刻为参照、表现更早完成的要求；并非所有 told 后面的现在时或现在完成时都一概错误。', 'D': '在相关的转述语境中，would see 可表示相对过去参照点还在后面的观看，方向与本题“此前已经看过”相反。'},
            2, PRACTICE, common_wrong_answers=['C：把本题明确的过去参照点改成了现在，未按要求呈现更早完成；不要把这个个案扩大为所有间接引语都必须后移。'],
            error_types=[G], estimated_time=40, tags=['过去完成时', '宾语从句']),

        fill('When I got home, I found I ____ (leave) my keys at school.',
             'had left',
             '「到家发现」是过去，「忘在学校」发生在它之前，'
             '属「过去的过去」，用过去完成时 had left。',
             2, PRACTICE, common_wrong_answers=['left：没有体现两个过去动作的先后关系'],
             error_types=[G], estimated_time=40, tags=['过去的过去', 'leave']),

        mcq('She had hardly sat down ____ the phone rang.',
            {'A': 'than', 'B': 'when', 'C': 'while', 'D': 'until'},
            'B',
            'hardly ... when ... 是固定结构，表示「刚……就……」，'
            '主句用过去完成时，when 从句用一般过去时；no sooner 才与 than 搭配。',
            {'A': 'than 与 hardly 不搭配，是 no sooner ... than 的搭配。',
             'B': '正确。hardly ... when ... 固定结构。',
             'C': 'while 强调两动作同时进行，不符合该结构。',
             'D': 'until 表「直到」，与句意不符。'},
            3, REVIEW, common_wrong_answers=['A：把 hardly...when 与 no sooner...than 两种结构混淆'],
            error_types=[G], estimated_time=45, tags=['hardly...when', '固定结构']),

        mcq('下列句子中【有语法错误】的一句是（判断过去完成时的参照点）：',
            {'A': 'By the end of last month, they had planted three thousand trees.',
             'B': 'The train had left when we got to the station.',
             'C': 'I have finished my homework before my mother came home.',
             'D': 'He told me that he had lost his wallet.'},
            'C',
            'before my mother came home 提供了过去的参照点，「完成作业」发生在那之前，'
            '应用过去完成时 had finished；have finished 的参照点是现在，与语境矛盾。',
            {'A': '正确。by the end of last month 是过去参照点。',
             'B': '正确。火车开走在到达之前，属过去的过去。',
             'C': '错误（本题答案）。参照点是过去，应用 had finished。',
             'D': '正确。宾语从句中发生在 told 之前用过去完成时。'},
            4, DIAGNOSTIC, common_wrong_answers=['C：看到「已经完成」就用现在完成时，忽略过去参照点'],
            error_types=[G], estimated_time=50, tags=['过去完成时', '参照点', '高频易错']),

        fill('The concert ____ (be) on for five minutes when we finally found our seats.',
             'had been',
             '「找到座位」是过去的时间点，「开演五分钟」在此之前已发生并延续，'
             '用过去完成时 had been。',
             3, ASSESSMENT, common_wrong_answers=['was：忽略 when 从句提供的过去参照点'],
             error_types=[G], estimated_time=45, tags=['过去完成时', '延续状态']),
    ],

    # ============================================================ GRAM-0012 完成时被动与情态被动（Batch 2）
    'GRAM-0012': [
        mcq('A new library ____ in our school since last September.',
            {'A': 'is built', 'B': 'built', 'C': 'has been built', 'D': 'was built'},
            'C',
            'since last September 表「从过去持续到现在」，用现在完成时；'
            'library 与 build 是被动关系，故用 has been built。',
            {'A': 'is built 与 since 时间段矛盾。',
             'B': 'built 既缺 be 又缺完成时。',
             'C': '正确。现在完成时被动 has been done。',
             'D': 'was built 是过去被动，无法与 since 连用。'},
            2, PRACTICE, common_wrong_answers=['D：只判断了被动，漏掉 since 要求的完成时'],
            error_types=[G], estimated_time=40, tags=['完成时被动', 'since']),

        mcq('These young trees must ____ every day in such hot weather.',
            {'A': 'water', 'B': 'be watered', 'C': 'have watered', 'D': 'watering'},
            'B',
            'trees 与 water 是被动关系（树被浇水），情态动词后用 be done，'
            '即 must be watered。',
            {'A': 'water 是主动形式，成了「树浇别人」。',
             'B': '正确。情态动词 + be done 构成情态被动。',
             'C': 'have watered 主动且缺少 be。',
             'D': 'watering 是非谓语，不能作谓语。'},
            2, PRACTICE, common_wrong_answers=['A：忽略主语 trees 是被浇水的对象'],
            error_types=[G], estimated_time=35, tags=['情态被动', 'must be done']),

        fill('The old bridge ____ (repair) twice since it was built.',
             'has been repaired',
             'since it was built 表从过去持续到现在，用现在完成时；'
             'bridge 与 repair 是被动关系，用 has been repaired。',
             3, PRACTICE, common_wrong_answers=['has repaired：漏掉被动；is repaired：漏掉完成时'],
             error_types=[G], estimated_time=45, tags=['完成时被动', 'since']),

        mcq('The report ____ by the manager before the meeting began.',
            {'A': 'checked', 'B': 'had checked', 'C': 'had been checked', 'D': 'has been checked'},
            'C',
            'before the meeting began 是过去参照点，「审阅报告」发生在它之前，'
            '用过去完成时；report 与 check 是被动关系，故用 had been checked。',
            {'A': 'checked 缺 be 和完成时。',
             'B': 'had checked 是主动形式，成了「报告审阅别人」。',
             'C': '正确。过去完成时被动 had been done。',
             'D': 'has been checked 参照点是现在，与 before the meeting began 矛盾。'},
            3, REVIEW, common_wrong_answers=['D：忽略 before 从句把参照点定在过去'],
            error_types=[G], estimated_time=45, tags=['完成时被动', '过去完成时']),

        mcq('下列句子中【有语法错误】的一句是（判断情态被动构成）：',
            {'A': 'The thief was caught by the police last night.',
             'B': 'My bike has been stolen, so I have to walk to school.',
             'C': 'The problem must discuss at the meeting tomorrow.',
             'D': 'Over one hundred patients have been treated in the camp so far.'},
            'C',
            'problem 与 discuss 是被动关系，情态动词后必须用 be done，'
            'C 应改为 The problem must be discussed at the meeting tomorrow.',
            {'A': '正确。was caught 构成过去被动。',
             'B': '正确。has been stolen 构成完成时被动。',
             'C': '错误（本题答案）。情态动词后缺 be，应为 must be discussed。',
             'D': '正确。have been treated 构成完成时被动。'},
            4, DIAGNOSTIC, common_wrong_answers=['C：情态动词后直接接了过去分词，漏掉 be'],
            error_types=[G], estimated_time=50, tags=['情态被动', '高频易错']),

        mcq('Look at the lock — the door ____ open by force.',
            {'A': 'must open', 'B': 'must be opened', 'C': 'must have opened', 'D': 'must have been opened'},
            'D',
            '「锁被撬坏」说明「门被撬开」这件事发生在过去，'
            '对过去已发生的被动动作做推测用 must have been done。',
            {'A': 'must open 主动且无完成含义。',
             'B': 'must be opened 表对现在/将来的推测，与「锁已坏」的过去事实不符。',
             'C': 'must have opened 主动，成了「门撬别人」。',
             'D': '正确。must have been done 表对过去被动动作的推测。'},
            4, ASSESSMENT, common_wrong_answers=['B：能想到被动，但没识别出「对过去的推测」需要 have been'],
            error_types=[G], estimated_time=50, tags=['must have been done', '情态 + 完成被动']),

        mcq('Our school hall ____ recently, and it can hold twice as many people now.',
            {'A': 'was decorated', 'B': 'has been decorated', 'C': 'decorated', 'D': 'is decorating'},
            'B',
            'recently 与「现在能容纳更多人」表明动作已完成且影响现在，'
            'hall 与 decorate 是被动关系，用现在完成时被动 has been decorated。',
            {'A': 'was decorated 不强调对现在的影响，与 now 的语境衔接弱。',
             'B': '正确。完成时被动 has been done。',
             'C': 'decorated 缺 be，且时态不符。',
             'D': 'is decorating 是主动进行，不成立。'},
            2, PRACTICE, common_wrong_answers=['A：忽略 recently 与 now 提示的「影响到现在」'],
            error_types=[G], estimated_time=40, tags=['完成时被动', 'recently']),

        fill('The wounded bird ____ (take) to the animal hospital by a kind student already.',
             'has been taken',
             'already 与完成语境搭配，bird 与 take 是被动关系（鸟被送去），'
             '用现在完成时被动 has been taken。',
             3, PRACTICE, common_wrong_answers=['was taken：漏掉 already 要求的完成时；has taken：漏掉被动'],
             error_types=[G], estimated_time=45, tags=['完成时被动', 'already']),

        mcq('Such books ____ to children under twelve in the library.',
            {'A': 'must not lend', 'B': 'must not be lent', 'C': 'must not have lent', 'D': 'must not lending'},
            'B',
            'books 与 lend 是被动关系（书被借出），情态动词后用 be done 的否定式 '
            'must not be lent（lend 的过去分词为 lent）。',
            {'A': 'must not lend 是主动形式，成了「书借别人」。',
             'B': '正确。情态被动否定 must not be done。',
             'C': 'have lent 主动且语态错误。',
             'D': 'lending 是非谓语，不能作谓语。'},
            3, PRACTICE, common_wrong_answers=['A：忽略主语 books 是被借出的对象'],
            error_types=[G], estimated_time=45, tags=['情态被动', '否定式']),
    ],
}

# New authored wording must bypass the historical owner waiver; the strict
# source-provenance validator promotes only the verified output to STRUCTURE_OK.
QUESTIONS['GRAM-0008'][1]['version'] = 'QB v1.0+time-perspective-20261002-v1'
QUESTIONS['GRAM-0008'][1]['verification_status'] = 'NEEDS_REVIEW'
