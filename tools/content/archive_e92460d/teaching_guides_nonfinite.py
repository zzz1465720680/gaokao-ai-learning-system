"""Original explain-first lessons for the remaining non-finite verb topics.

Stable IDs and titles follow tools/kbdata/grammar.py. References support grammar
rules, not the originality or independent teacher review of these examples.
"""

from .teaching_guides import concept, example, contrast, guide


NONFINITE_GUIDES = {
    # 不定式作主语与表语
    'GRAM-0102': guide(
        '“整理资料很费时间”谈论的是一件事；“我的任务是整理资料”解释的是任务内容。同样的 to organise，可以在句子里承担不同工作。先看它回答什么，再认主语或表语。',
        [
            concept('作主语：把整件事作为谈论对象', 'To repair the old clock takes patience. 中，主语是整个 to repair the old clock，不只是 clock。repair 仍有自己的宾语 the old clock，但整段在大句中占主语位置。把这一件事看成一个整体，谓语用 takes；不能让宾语的单复数决定外层谓语。'),
            concept('形式主语 it：长内容往后放', '英语常先说评价，再补被评价的事：It takes patience to repair the old clock. 或 It is difficult to repair it. 前一个 it 不指某件物品，只先占主语位置；后面的 to do 才说明在谈什么。这不是把任何句首词换成 it 的万能改写。'),
            concept('for 与 of：评价事情还是评价人的行为', 'It is difficult for Ben to lift the box. 说“对 Ben 而言，搬箱子难”；It is kind of Ben to carry my bag. 说 Ben 这样做很体贴。difficult、possible 等常评价事情，kind、careless 等可评价人的行为；不根据中文都有“对某人”就随意互换。'),
            concept('作表语：说明目标、职责或计划的内容', 'Our task is to check every label. 中 is 连接“任务”和它的具体内容，to check every label 作表语。这里不是“正在检查”：Our team is checking every label. 中 is checking 才是进行时谓语。be 后还可接形容词、名词等，不是见 be 就加 to。'),
        ],
        [
            example('把一件困难的事改成自然的评价句', '原创情境：新成员不熟悉馆内布局。表达“对新成员来说，在五分钟内找到所有出口很难”，并看清主语。', [
                ('先写出被评价的整件事', '动作是 find all the exits in five minutes。出口是 find 的宾语；被评价的并非“所有出口”，而是“五分钟内找到它们”这件事。'),
                ('安排先评价后解释的结构', '先用 It is difficult 占好主语、系动词、表语位置，再放 to find all the exits in five minutes，避免句首堆太长。'),
                ('标出动作执行者', '找出口的是新成员，因此加 for new members。difficult 评价任务难度，不评价新成员的品行，所以不换成 of。'),
                ('回读主谓关系', '主句是 It is difficult；to find 没有人称和独立时态。new members 虽为复数，也不使 is 变成 are。'),
            ], 'It is difficult for new members to find all the exits in five minutes.\n意为：对新成员而言，在五分钟内找到所有出口很难。', '遇到 important、easy、possible 等表达时，先说清被评价的事，再决定是否需要 for + 执行者；不要盲目套用 of。'),
            example('“任务是什么”与“现在在做什么”分开说', '原创情境：志愿者的任务是给旧地图编号；此刻他们在擦桌子。将两层信息分别写清楚。', [
                ('给任务一个内容', 'Our task 作主语，单数 task 配 is；to number the old maps 解释任务内容，因此作表语。'),
                ('给当前活动一个完整谓语', 'We 作主语，are cleaning 表示此刻正在擦，the tables 是 cleaning 的宾语。这里没有“任务等于擦桌子”的关系。'),
                ('核对两句并不冲突', '任务是编号，不保证此刻已在编号；正在擦桌子也不改变任务内容。不定式不能被机械解释为尚未发生，进行时则突出当前过程。'),
            ], 'Our task is to number the old maps. Right now, we are cleaning the tables.\n第一句的 to number 是表语；第二句的 are cleaning 是完整谓语。', '看到 My aim/job/plan is ...，可问“后面是否在解释主语内容”；看到人或团队 + be doing，要检查是否在陈述正在做的事。'),
        ],
        [contrast('It was thoughtful of Jia to save me a seat.：评价 Jia 的体贴行为', 'It was difficult for Jia to find a seat.：评价找座位的难度', 'of 与 for 的选择取决于评价关系及形容词搭配，不取决于人名。'),
         contrast('To organise these files takes time.：整件事作主语', 'The plan is to organise these files.：整件事解释 plan', '先看位置与职能；to do 的形式相同，不代表成分相同。')],
        ['不要写 Our task is number the maps.；此处表语需要 to number。', '不要把 it 形式主语结构一律换成 this/that；它们通常带有指代或指示意义。', '不定式和动名词都能谈论活动，不能背成“主语只用 to do”或“所有 It is 后只用 to do”。'],
        ['主语：这句话谈论什么事；表语：主语的内容是什么。', '长主语常后置，用 it 先占位，再补完整行动。', '核对 for/of、主谓一致，并区分 is to do 与 is doing。'],
    ),

    # 不定式作宾语
    'GRAM-0103': guide(
        '“决定什么？”可以回答“决定去核对地址”。to check the address 补足 decide 的内容。这里最重要的是前一个动词怎样接下去，而不是先猜动作发生在现在还是将来。',
        [
            concept('把动词和它需要的后续结构一起记', 'decide to do、hope to do、agree to do、manage to do 是常见结构。主句动词变化时，后面的不定式不随人称变化：She decides/decided to stay. 学的是“这个意思下怎样接另一动作”，不是声称这些动词不能接名词或其他从句。'),
            concept('搭配先于“主动、将来”的猜法', 'We managed to unlock the gate. 说我们成功打开了门，to unlock 并不是尚未发生的动作。We hope to unlock it. 则只表示希望。非谓语形式不独立保证事件发生，manage、hope 及上下文共同决定意思。'),
            concept('谁去做：不要任意插入一个人', 'I hope to join. 中通常是我参加；希望别人参加可说 I hope that Mei can join.，不写 I hope Mei to join.。want 可以用 I want Mei to join.。意思相近不代表搭配完全相同。'),
            concept('否定与疑问词：整块内容一起看', 'decide not to leave 表示决定“不走”；not decide to leave 表示没有作出“走”的决定，不能自动推出决定留下。know what to pack、choose where to sit 中，疑问词 + to do 整体补足信息；what/which 等若已作宾语，就别重复添加 it。not to do 是基础写作清楚稳妥的否定形式，但不能把所有 to not do 都宣判为语法错误。'),
        ],
        [
            example('过去已经成功的事也能用 to do', '原创句：After several attempts, Priya managed to open the jammed drawer.\n说明 to open 为什么不是“将来才开”。', [
                ('找到承担叙事时间的部分', 'managed 是一般过去时谓语；After several attempts 提供经过多次尝试的背景。to open 没有独立过去式。'),
                ('读取前一个动词的意义', 'manage to do 在这里表示克服困难而成功做成。打开抽屉的成功来自 managed to 的整体意义，不来自 to 的“未来”标签。'),
                ('确定补足内容与执行者', '成功做什么？open the jammed drawer；谁打开？Priya。后面直接接不定式，不能换成 managed opening。'),
            ], '经过几次尝试，Priya 终于打开了卡住的抽屉。\nto open 补足 managed 的内容，所说的打开动作已在过去成功完成。', '将 managed 换成 hoped，句子变成过去抱有希望，并不保证成功。理解结果时，要读主句动词，不能只读不定式形式。'),
            example('把“不知道带什么”接成一整块', '原创情境：野外调查前，Leo 不知道带哪些工具，于是决定先不打包。', [
                ('处理信息缺口', '不知道的是“哪些工具该带”，可用 which tools to pack 整体接在 did not know 后面。which tools 已是 pack 的宾语。'),
                ('组织外层句子', 'Leo did not know which tools to pack. 中 did not know 承担过去时与否定；pack 保持原形，不再写 packed，也不在末尾重复 them。'),
                ('把第二个否定放准', '“决定暂不打包”是 decided not to pack yet；若写 did not decide to pack，只说他没有作出打包决定，信息更弱。'),
            ], 'Leo did not know which tools to pack, so he decided not to pack yet.\nwhich tools to pack 是知道与否的内容；not to pack yet 是决定的内容。', 'how to repair the lamp 中 how 表方式，the lamp 仍须作 repair 的宾语；what to repair 中 what 本身作宾语，结构不同。'),
        ],
        [contrast('She promised to help.：承诺自己帮忙', 'She encouraged me to help.：鼓励我帮忙', '先看动词结构，再找后一个动作由谁完成；不是最近的名词总是执行者。'),
         contrast('They decided not to publish it.：作出不发布的决定', 'They did not decide to publish it.：没有作出发布决定', '否定的位置改变否定的范围。')],
        ['不要因为事情发生在过去，就把 to 后改成过去式。', '不要写 I hope you to arrive early.；可写 I hope you arrive early. 或 I hope you can arrive early.。', '不要把“常接 to do”扩张成“该动词只允许一种后续结构”。'],
        ['先认主句动词的具体意思与搭配，再补 to do。', '同时检查执行者、否定范围和疑问词是否已填补宾语。', 'to do 不等于未来；是否已做成由句意决定。'],
    ),

    # 不定式作宾语补足语
    'GRAM-0104': guide(
        'The guide asked us to wait. 里面有两组关系：导游提出要求；我们去等。us 既是 asked 的宾语，又是 wait 的动作执行者。把这两层看清，宾补就不再是一串难背的符号。',
        [
            concept('宾语与宾补：先交代对谁，再交代做什么', 'ask/tell/remind/encourage/allow + 人 + to do 中，人是主句动词的宾语，to do 补充说明要求或允许这个人做的事。The coach reminded us to stretch. 不是教练自己拉伸，而是 us 去拉伸。否定常写 reminded us not to run。'),
            concept('make、let、help 的主动结构分别记', 'make + 人 + do 表使某人做；let + 人 + do 表允许某人做，两者这里不用 to。help + 人 + do/to do 两种都常见。动词后的宾语并不自动要求不定式，find the door locked 等还可用别种宾补，要认具体搭配。'),
            concept('变被动要看动词，不能统一“还原 to”', 'They made us rewrite it. → We were made to rewrite it.，make 这一结构被动时加 to。let 表允许时通常改成 be allowed to do，不套 We were let to ...。have + 人 + do 也不能照搬为 was had to do；这是不同动词的结构限制。'),
            concept('感官动词：完整事件与进行画面', 'see/hear/watch/notice + 人 + do 常把动作作为一个完整事件来观察；+ 人 + doing 常呈现动作正在进行的画面。I saw him step onto the bus. 与 I saw him waiting for the bus. 关注点不同。不能把 do 硬解释成“看到了动作的每一毫秒”，也不能把 doing 解释成动作永远没完成。'),
        ],
        [
            example('提醒谁不要触摸展品？', '原创情境：工作人员提醒参观者不要碰玻璃模型。表达这一要求，并分析两个动作的执行者。', [
                ('先放提醒事件', 'The assistant reminded the visitors ... 中 assistant 发出提醒，visitors 是提醒的对象；reminded 已承担主句过去时。'),
                ('补上被提醒的行为', '不要碰模型的是 visitors，所以后面用宾补 not to touch the glass model。not 否定 touch，而不是否定提醒这件事。'),
                ('核对搭配与代词位置', 'remind + 宾语 + to do，需要保留 to；不能仿照 make 写 reminded the visitors touch，也不能无依据换成 touching。'),
            ], 'The assistant reminded the visitors not to touch the glass model.\n工作人员提醒参观者不要触摸玻璃模型。', '换成 The visitors were reminded not to touch ...，visitors 成为主句主语，仍是 touch 的执行者；不定式内部意义保持不变。'),
            example('make 和 let 不能用同一种被动模板', '原创句：The instructor made the trainees repeat the signal. The instructor let them leave early.\n分别把重心转到受训者身上。', [
                ('确认两个主动结构', 'made the trainees repeat 和 let them leave 都是宾语后接不带 to 的原形；repeat/leave 不随过去时改成 repeated/left。'),
                ('处理 make 的被动', '把 the trainees 提到主语位置，过去被动用 were made，后面需要 to repeat the signal。此时 to 不能遗漏。'),
                ('处理 let 的许可意义', '“获准早走”自然写 They were allowed to leave early.。不能把 make 的规则直接迁移为 were let to leave。'),
                ('回读语气差异', '第一句是被要求重复信号；第二句是获准早走。改写既保留结构，也保留强制与许可的差别。'),
            ], 'The trainees were made to repeat the signal. They were allowed to leave early.\n受训者被要求重复信号，并获准提早离开。', '遇到宾补先查前面的动词；“宾语 + 原形”的主动句并不都有相同的被动改写方式。'),
        ],
        [contrast('The host let us use the side door.：let 后用 use', 'We were allowed to use the side door.：许可被动用 allowed to', 'let 的许可结构不能照抄 make 的被动形式。'),
         contrast('I watched Mei fold the map.：把折地图看成完整事件', 'I watched Mei folding the map.：描写当时折地图的过程', '感官动词后 do/doing 的差别是观察视角；两句都由 Mei 做动作。')],
        ['不要写 encouraged me join；本结构需要 to join。', '不要写 was made repeat；被动 make 需要 to repeat。', '不要说“所有宾语后的动词都用 to do”，也不要说“所有省 to 的结构变被动都能加回 to”。'],
        ['先找主句动作、宾语，再找宾语要做的动作。', 'ask/allow 等用 to do；make/let 主动用 do；help 两种都可以。', '被动形式逐个核对；感官动词还要区分事件与过程。'],
    ),

    # 不定式作目的状语与结果状语
    'GRAM-0105': guide(
        '“我跑去拿伞”和“我跑回去，却发现伞不见了”都有前后两个动作，但一个说打算，一个说实际遇到的结果。不要把句尾的 to do 一律翻成“为了”。',
        [
            concept('目的：回答为什么做前面的事', 'Mara moved closer to read the small print. 中 to read 解释走近的目的。目的只说意图，不保证看清了。普通目的不定式的执行者通常与主句主语相同；若需要说明别人去做，用 so that 等明确主语的结构往往更清楚。'),
            concept('否定目的：想避免什么', 'in order to、so as to 可使目的更明显；避免某事用 in order not to / so as not to。In order to 可以自然放在句首；基础写作中 so as to 通常放在主句后，更稳妥，不把位置习惯说成一切语境中的绝对禁令。'),
            concept('意外结果：only to 常指最后却发生了什么', 'She opened the folder, only to find it empty. 不是她打开文件夹“为了发现它为空”，而是实际发现一个出乎预料的结果。to find 中 find 不独立表达将来。only to 的意外结果也不等于所有带 to 的结果都令人失望。'),
            concept('程度带出的结果：too ... to 与 enough to', 'The lid was too tight for me to open. 表示紧到我打不开；The label was clear enough to read. 表示清楚到可以读。这里的不定式说明程度达到的可能或受限结果，不是物体自身的目的。for me 标出 opener；句中 lid 已对应 open 的对象，不再加 it。'),
            concept('物品用途与人的行动目的分开', 'a brush for cleaning bottles 说明刷子的用途；I bought a brush to clean the bottles. 说明我买它的目的。for + doing 可以表达用途等意义，不能因此把所有行动目的改为 for doing。'),
        ],
        [
            example('意图可以没有实现', '原创情境：Nina 给相同的盒子贴标签，是为了避免混淆；后来雨水把标签淋坏了。', [
                ('先写实际行动', 'Nina labelled the boxes. 中 labelled 是主句谓语，说明她确实贴了标签。'),
                ('补出行动的理由', '她贴标签是想避免盒子混淆，因此加 to avoid confusion；Nina 是 labelled 和 avoid 的共同执行者。'),
                ('保留后来发生的结果', 'but the rain washed the labels off 表示意图受到破坏。前面的 to avoid 不承诺最终成功，因此两层信息并不矛盾。'),
            ], 'Nina labelled the boxes to avoid confusion, but the rain washed the labels off.\n她给盒子贴标签以免混淆，但雨水把标签冲掉了。', '目的句能接“但是没有成功”。如果把 to avoid 改成一个已经实现的结果陈述，原来不保证成功的意思就变了。'),
            example('先期待，再发现：解释 only to', '原创情境：Owen 带着需要打印的材料来到电脑室，却发现所有电脑都坏了。', [
                ('写清主要动作', 'Owen went to the computer room. 是已发生的到达行为；他期待在那里打印材料。'),
                ('问后续信息属于计划还是发现', '所有电脑坏了是到达后遇见的情况，显然不是他去电脑室想达到的目标。'),
                ('选择意外结果结构', '用 only to find that all the computers were out of order。find 后 that 从句说明发现的内容；were 属于该从句，不与 went 冲突。'),
                ('防止误译', 'only to find 应读为“结果却发现”，不能译成“只是为了发现”；to find 也不表示未来发现。'),
            ], 'Owen went to the computer room, only to find that all the computers were out of order.\n他来到电脑室，结果却发现所有电脑都出了故障。', '读句尾 to do 时先试译“为了”与“结果”，再用人物意图、事件先后和上下文检验，不靠位置猜。'),
        ],
        [contrast('She opened the drawer to look for a ruler.：目的', 'She opened the drawer, only to find a broken ruler.：意外结果', '形式同为 to do，逻辑来自语境；不能把发现坏尺子当作开抽屉的意图。'),
         contrast('The box is light enough for me to carry.：程度允许我搬', 'I emptied the box to carry it more easily.：我为方便搬而清空', '前句说明条件或能力，后句说明行动目的；后句 it 是 carry 所需的对象。')],
        ['不要把 only to 看成 so as to 的同义短语。', '不要把“有将来意义”当作选择所有不定式的充分理由。', 'The lid is too tight to open. 中不重复 it；但 I used a tool to open it. 中 it 是必要对象，不能机械删。'],
        ['目的问“想达到什么”；结果问“最后发生或能够发生什么”。', 'only to 常呈现意外结果；too/enough 结构呈现程度关系。', '最后核对谁做动作，以及该动词的对象是否已经由前面的名词承担。'],
    ),

    # 动名词作主语与宾语
    'GRAM-0106': guide(
        '“检查路线能节省时间”把一个动作当作整件事来谈。checking the route 仍然有动作和对象，但整块可以像名词一样占主语或宾语的位置。先看整块做什么，不只盯着 -ing。',
        [
            concept('外层像名词，内部仍像动词', 'Checking the route carefully saves time. 中 Checking the route carefully 整体作主语；内部 check 仍接宾语 the route，并由 carefully 修饰。不是把 checking 变成普通物品名词，就能随意加复数。'),
            concept('一个活动整体作主语，通常配单数谓语', 'Collecting old maps is my hobby. 中虽有复数 maps，主语仍是“收集旧地图”这一活动，所以用 is。两个独立活动用 and 并列时可以用复数：Swimming and cycling are different activities.，不能把所有带 -ing 的主语都硬判单数。'),
            concept('动词后接 -ing 是具体搭配', 'enjoy reading、avoid rushing、finish checking、suggest meeting 是常见形式。说“这些结构后用 -ing”不等于这些动词绝不能接名词或 that 从句。We suggested that the meeting start earlier. 也成立，不能只背成 suggest 后永远只有 doing。'),
            concept('介词之后谈动作，常用 -ing', 'by checking、without asking、interested in drawing 中，-ing 内容跟在介词后。look forward to seeing 中 to 也是介词，可接一个名词：look forward to the visit；want to see 中的 to 是不定式标记，不可据一个 to 就决定词形。'),
            concept('否定及被动也属于这整件事', 'not checking 表示不检查这件事；being checked 表示被检查这件事。He dislikes being interrupted. 不是他打断别人，而是他不喜欢自己被打断。这里 being interrupted 不一定指此刻正在发生，时间仍由上下文决定。'),
        ],
        [
            example('复数名词藏在主语里，也不决定谓语', '原创句：Checking the batteries before each trip prevents delays.\n解释为什么不是 prevent。', [
                ('确定主语完整范围', 'Checking the batteries before each trip 整体是句子谈论的活动；不能把紧靠动词前后的 batteries 单独当成主语。'),
                ('拆开内部关系', 'check 的对象是 the batteries；before each trip 说明检查时间。这些词都在“检查”这件事内部。'),
                ('给外层选择谓语', '一个检查习惯作为整体主语，配一般现在时单数 prevents；delays 是 prevents 的宾语。'),
            ], 'Checking the batteries before each trip prevents delays.\n每次出发前检查电池，可以避免耽误。', '先给主语整体加括号，再选外层谓语。若改为 The batteries need checking.，主语已经变成 batteries，不能沿用原分析。'),
            example('同一句里的两个 to 有不同身份', '原创情境：我们想见新导师，并期待与她一起学习。用 want 和 look forward to 分别表达。', [
                ('先处理想做的事', 'want 后直接接另一个动作时，此处用 want to meet；to 是不定式标记，meet 保持原形。'),
                ('再处理期待的事', 'look forward to 是完整搭配，其中 to 是介词。后接学习活动，用 learning，不用 learn。'),
                ('核对谁和谁一起做', 'with her 表示与导师一起；her 指导师。两个动作都是 we 去做，不需要给 learning 单独加一个新主语。'),
            ], 'We want to meet our new tutor, and we look forward to learning with her.\nwant to meet 与 look forward to learning 形式不同，由各自搭配决定。', '检查 be used to working（习惯工作）与 used to work（过去常工作）时也要读完整结构；相同的 to 并不保证相同词形。'),
        ],
        [contrast('Repairing bicycles takes patience.：活动作主语', 'The student repairing bicycles is patient.：repairing ... 修饰 student', '同是 -ing，前者整体承担名词性位置，后者说明哪个学生。'),
         contrast('They avoid being photographed.：避免自己被拍', 'They avoid photographing strangers.：避免拍陌生人', '被动结构由动作落在谁身上决定，不能只因看见 -ing 就认主动。')],
        ['不要让 -ing 短语内部宾语的复数形式误导外层主谓一致。', '不要写 look forward to meet；此处应用 meeting。', '不要把 being done 一律翻成“现在正在被做”，也不要把动名词和现在分词仅凭词尾分开。'],
        ['先把整件事作为一块，确定主语、动词宾语或介词后的位置。', '内部保留动词需要的对象和修饰语，外层按整个活动组织句子。', '搭配、介词身份、主谓一致与主被动各检查一次。'],
    ),

    # 现在分词作定语
    'GRAM-0108': guide(
        'The people waiting near the gate waved to us. 先读“人们向我们挥手”，再补“哪些人？门边等候的那些人”。waiting near the gate 是给名词加说明，不是另起一个没连接的谓语。',
        [
            concept('找到它修饰的名词，不只找主句主语', 'We thanked the volunteers carrying the boxes. 中 carrying the boxes 修饰宾语 volunteers，执行搬箱子动作的是 volunteers，不是主句主语 we。定语中的动作归所修饰名词；这与普通分词状语查主句主语的办法不同。'),
            concept('前置与后置：看修饰内容有多长', '单个分词常放名词前，如 a smiling visitor；带宾语、地点等内容的短语常放名词后，如 a visitor carrying a red case。核心是整段说明跟哪个名词组合，不把长短规律当成所有搭配的绝对词序法。'),
            concept('“现在分词”不是现在时，也不必都在进行', 'The people waiting outside yesterday were cold. 的 waiting 在过去场景中理解。a path leading to the river 可说一条通河的小路，并非小路正在移动。-ing 修饰语可以描述当时活动，也可以描述通常功能或关系，时间从上下文判断。'),
            concept('主动修饰与正在被动要分清', 'workers repairing the roof 是工人在修屋顶；the roof being repaired 是屋顶正在被修。后者的整个 being repaired 是被动结构，不能因为最前面有 -ing 就认作主动。只有 roof repairing ... 会让屋顶成了修理者。'),
        ],
        [
            example('过去场景为什么仍然用 waiting？', '原创句：The hikers waiting beside the old bridge were given dry coats.\n解释两个动词结构分别做什么。', [
                ('先抓外层主干', 'The hikers were given dry coats. 中 were given 是一般过去时被动谓语，说明徒步者领到了干外套。'),
                ('补回是哪群人', 'waiting beside the old bridge 修饰 hikers；谁在等？徒步者。可展开为 who were waiting beside the old bridge。'),
                ('核对时间与形式', '等候发生在过去场景里，但修饰语仍是 waiting。若写 waited 且不加关系词或连接方式，就破坏了当前的后置修饰结构。'),
            ], '在老桥旁等候的徒步者领到了干外套。\nwaiting ... 是后置定语；were given 是主句谓语。', '阅读时先把修饰语括起来，读出外层主干，再补名词范围。-ing 本身不把事情拉回现在。'),
            example('同一项维修，工人与设备的关系不同', '原创情境：我们给正在修电梯的工人送水；正在维修的电梯目前不能使用。', [
                ('从工人一侧写', '工人执行 repair，用 the workers repairing the lift。repairing the lift 说明是哪群工人。'),
                ('从电梯一侧写', '电梯承受 repair，且强调维修正在展开，用 the lift being repaired；不能写 the lift repairing。'),
                ('补上两句各自的谓语', '第一句 We brought water to ... 的谓语是 brought；第二句 The lift ... is unavailable 的谓语是 is。两个修饰语都不能取代主句谓语。'),
            ], 'We brought water to the workers repairing the lift. The lift being repaired is unavailable.\n我们给正在修电梯的工人送了水；正在维修的电梯不能使用。', '先写出“工人修电梯”这个小关系，再决定正在修饰执行者还是承受者；being 不是可以随便删掉的装饰。'),
        ],
        [contrast('a student carrying a camera：学生在携带相机', 'a bag for carrying a camera：包的用途是装相机', '前者描写名词的行为，后者说明物品用途；不要把所有含 -ing 的名词组合都当作相同结构。'),
         contrast('a path leading to the lake：通向湖的路径', 'a child running towards the lake：向湖跑的孩子', '都能作修饰，但只有后者明显呈现一个正在展开的动作。')],
        ['不要用“现在分词”这个名称推断绝对现在时间。', '不能把所有定语从句都只删 who/which + be；表达完结事实、复杂时态或不同主语时，要另行检查能否保留原意。', '修饰语的逻辑主语是被修饰名词：主动时它是执行者，被动时它是承受者，它未必是整个句子的主语。'],
        ['先找到被说明的名词，再读出“谁做什么”的关系。', '分开后置修饰与主句谓语；长句可先去修饰读主干。', '主动 -ing、被动 being done 以及实际时间都必须放回语境。'],
    ),

    # 过去分词作定语
    'GRAM-0109': guide(
        '“寄出的信”和“落下的叶子”都可能用过去分词，但原因不同：信是被寄出的，叶子却不是被别人“落下”的。先理解名词与动作的关系，再使用 done。',
        [
            concept('常见用法：修饰动作的承受者', 'the tickets printed yesterday 中 tickets 是 print 的对象，可展开为 the tickets that were printed yesterday。printed yesterday 整体作定语；yesterday 说明打印时间，不是 printed 一出现就自动代表过去时。'),
            concept('形式与谓语分工：不规则词形尤其要认清', 'a broken handle、the note written in pencil 中 broken、written 是过去分词。The handle was broken. 中 was broken 构成主句的系表或被动结构，需凭语境区分状态与动作；单独的 broken 修饰语不承担句子的时态。规则动词的过去式与过去分词常同形，更需要看结构。'),
            concept('主动结果状态：fallen 是有边界的例外', 'fallen leaves 可解释为 leaves that have fallen，叶子已经落下，处于落地后的状态；不是 leaves that were fallen。类似用法与具体不及物动词及常用搭配有关，不能推广为“任何主动动作做完都可用 done 修饰执行者”。要说做完作业的学生，可用 students who have finished their homework。'),
            concept('被动并不等于过去：比较三个时间视角', 'the forms collected each Friday 指每周五被收集的表；the forms being collected now 强调此刻正在被收集；the forms to be collected tomorrow 表示安排在明天收集。定语形式与时间词共同表达信息，done 不能简单等同“以前已经做完”。'),
        ],
        [
            example('找出信里的内容，而不是又把信寄一次', '原创句：The letters delivered yesterday contain the missing details.\n解释 delivered 和 contain 的职能。', [
                ('找到主要陈述', 'The letters contain the missing details. 是主干：这些信包含缺失的细节。主句谓语 contain 与复数 letters 一致。'),
                ('恢复修饰关系', 'delivered yesterday 说明哪些信；letters 是被递送的对象，可展开为 that were delivered yesterday。'),
                ('核对句内两个时间层次', '递送发生在昨天，而信现在仍含有这些细节。不能因为 yesterday 就把 contain 机械改成过去时。'),
            ], '昨天送到的那些信包含了缺失的细节。\ndelivered yesterday 是后置定语，contain 是主句谓语。', '若单独说“那些信昨天送到了”，可写 The letters were delivered yesterday.；失去原来的 contain 后，需要补齐被动谓语中的 were。'),
            example('正在落与已经落，不是主动与被动', '原创情境：风中有叶子正在飘落，地面已有落叶。分别说明 a falling leaf 与 a fallen leaf。', [
                ('还原叶子自己的变化', '基本动词关系是 A leaf falls.，这里 fall 不接一个“被落下的对象”；叶子本身经历落下。'),
                ('区分过程与结果状态', 'falling 描写下落过程；fallen 描写落下之后的状态。这组对比没有把主动变成被动。'),
                ('把选择放入完整句', 'A falling leaf passed the window. 描述窗外掠过的过程；A fallen leaf lay on the step. 描述台阶上已有的落叶。'),
                ('画出推广边界', '不能照此造 a finished student 来表示学生完成作业。finish homework 的执行者和对象不同；要保留动作关系，用 a student who has finished the homework。'),
            ], 'A falling leaf passed the window. A fallen leaf lay on the step.\n一片正在落下的叶子从窗前掠过；台阶上躺着一片落叶。', '遇到 risen、retired 等分词性修饰时查具体搭配和意义，不要用“完成即 done”制造任意的新表达。'),
        ],
        [contrast('the posters designed by our class：海报被设计', 'fallen branches：树枝已落下的结果状态', '过去分词修饰语常表被动，也有具体词汇允许的主动结果状态；必须说清是哪一种。'),
         contrast('the bridge repaired last year：去年修过的桥', 'the bridge being repaired now：现在正在修的桥', '是否突出正在进行的被动过程，会影响形式；不是两者都只写 repaired。')],
        ['过去分词不是独立过去时，不能替主句决定时间。', '不能凭“动作完成了”就让主动执行者接过去分词。', 'write 的过去式是 wrote，过去分词是 written；break 对应 broke/broken，要按所需结构选择。'],
        ['先问名词是承受动作，还是处于某个词允许的结果状态。', '再看修饰语与主句谓语各自承担的信息，不漏助动词。', '需要正在被动用 being done；需要待办被动可用 to be done。'],
    ),

    # 现在分词作状语
    'GRAM-0110': guide(
        '“她扶着栏杆，慢慢下楼”可以把主要动作与背景动作合在一起。分词状语的作用是连接信息，不是看到逗号就加 -ing。先决定哪件事是主线，再说明另一件事与它的关系。',
        [
            concept('主线与背景：先确定逻辑关系', 'Holding the rail, Aya walked downstairs. 中 walked 是主线，holding 交代伴随动作。Knowing the route, Aya led the group. 中 knowing 则交代原因。“主动”只解决动作归谁，还不能单独决定它是伴随、原因还是目的。'),
            concept('普通主语相关状语：让主句主语接住动作', 'Closing the notebook, Ben stood up. 通常由 Ben 合上笔记本。写 Closing the notebook, the bell rang. 就把合本子的动作错挂到 bell 上。普通无明示主语的这种分词状语，基础写作应保证动作与主句主语相符。'),
            concept('简单 -ing 不只表示严格同时', 'Opening the envelope, she found a tiny map. 可以说打开时随即发现。动作短暂相接，不必强求两个动作精确同时。若需要明确较早阶段已结束，可用 having done，如 Having checked every seat, we locked the hall.，不要改为 Checked every seat。'),
            concept('句尾结果有时回指整件事', 'The bus broke down, delaying the team. 中 delaying 表示公交故障造成队伍迟到，原因是前面整件事，不必硬找“公交车有意识地使人迟到”。这种结果附加语与句首描写某个人动作的状语有区别；不要把所有 -ing 状语都只按同一个模板解释。'),
            concept('独立结构会明说另一个主体', 'The rain stopping at last, we left the shelter. 中 rain 是 stopping 自己的主体，与 we 不同；这是带独立主体的结构，书面感较强。也可更清楚地写 When the rain finally stopped, we left ...。不能把这种结构与漏掉执行者的悬垂分词混为一谈。'),
        ],
        [
            example('把同一个人的两个动作分出主次', '原创情境：Eli 扶住梯子，并同时向屋顶上的姐姐喊话。用分词状语突出“喊话”这一主线。', [
                ('先确定主要陈述', 'Eli called to his sister on the roof. 说清谁喊、向谁喊；called 承担过去时。'),
                ('把伴随动作接上', '扶梯子的是 Eli，和主句主语一致，可用 Holding the ladder steadily 放在句首。steadily 修饰 holding 的方式。'),
                ('检验不是目的', '扶梯子是喊话时正在做的事，不是“为了扶梯子才喊话”。若写 to hold，就会改变逻辑，因此这里用 Holding。'),
            ], 'Holding the ladder steadily, Eli called to his sister on the roof.\nEli 稳稳扶住梯子，向屋顶上的姐姐喊话。', '若前半动作由别人做，就保留完整从句，例如 While Eli held the ladder, his sister climbed down.；不要为缩句而换错执行者。'),
            example('先检查全部座位，再锁门', '原创情境：我们确认礼堂每个座位都检查完后，才锁上大门。突出“检查完毕在先”。', [
                ('给两个动作排序', '先完成检查全部座位，后锁大门；不是边检查边锁。两件事都由 we 完成。'),
                ('选择主动先时形式', '用 Having checked every seat，having + 过去分词表达相对更早的完成动作。we 主动检查，不应单用 Checked。'),
                ('保留主句完整谓语', '主句写 we locked the main door；locked 表过去，having checked 自己不独立标定现在或过去。'),
                ('比较更直白的表达', 'After we had checked every seat, we locked the main door. 把先后关系直接写成从句；两种都清楚，不必为“高级”而强行缩句。'),
            ], 'Having checked every seat, we locked the main door.\n确认检查过每个座位后，我们锁上了大门。', '若写 After checking every seat, ...，after 已明示先后，通常也清楚；不能规定“只要先发生就必须 having done”。'),
        ],
        [contrast('Holding a torch, I entered the cellar.：我持灯进入', 'I entered the cellar to look for a box.：进去是为了找箱子', '先判断伴随还是目的，再判断形式；两个动作都是主动也可选不同结构。'),
         contrast('Seeing the smoke, we called for help.：we 看到烟', 'The road flooded, forcing us to turn back.：整件事迫使我们返回', '主语相关的动作状语与句尾事件结果要分别理解，不强套一个逻辑主语口号。')],
        ['不要因为句首有逗号就认为必须用 doing；要检查结构与句意。', '不要把所有 doing 解释成与主句精确同时，或把 doing 直接叫“现在时”。', '带独立主体的结构不是悬垂错误，但基础写作先用完整从句最便于保持清楚。'],
        ['选主线，再判断背景动作是时间、原因、伴随还是结果。', '普通动作状语要接对主句主语；独立结构需认出自己的主体。', '主动先时可用 having done，是否需要强调先时由语境决定。'],
    ),

    # 过去分词作状语
    'GRAM-0111': guide(
        '“被提醒后，他改了日期”里的他承受提醒；“改完日期后，他发出通知”里的他主动改日期。这两句都有先后，却不能都用 done 开头。被动关系与先后关系是两条不同的线。',
        [
            concept('done 状语通常写主语受到什么或处于什么状态', 'Warned about the thin ice, the walkers chose another path. 中 walkers 被警告，可理解为 Because they were warned ...。Tired after the long walk, she rested. 里的 tired 更像状态形容词。理解“受到警告/感到疲倦”比硬翻每个词为被动更自然。'),
            concept('连词可保留，让条件、让步更明确', 'If handled gently, the model will last longer. 中 if 明示条件，handled 与 model 是被动关系。Although damaged, the model still worked. 中 although 明示让步。缩写后不能失去原来的逻辑，若关系不清，保留完整从句更好。'),
            concept('主动完成不能靠 done 代替', '“做完作业后，Mina 出去散步”中 Mina 完成 homework，属于主动。要用 Having finished her homework, Mina went for a walk. 或 After Mina finished ...。Finished her homework, Mina ... 不能因“已做完”而成立。'),
            concept('被动和先时都要强调时：having been done', 'Having been checked twice, the report was ready to send. 说明报告先被检查两次，再达到可发送状态。checked twice 也可能靠语境表达相近意思；完成式强调先时，不是见到过去发生就一律添加 having been。'),
            concept('动作仍需接上正确主体', 'Surrounded by tall shelves, the desk looked small. 是 desk 被书架围住；若改成 Surrounded by tall shelves, I found the desk ...，通常就变成 I 被围住。状语位置改变并不自动保留原来的修饰对象。'),
        ],
        [
            example('条件中的被动，不是过去时间', '原创情境：只要用软布擦拭，这块屏幕就能保持干净。说明条件中的过去分词为何不表示过去。', [
                ('写出完整条件', 'If the screen is wiped with a soft cloth, it will stay clean. screen 承受 wipe；条件关系由 if 表明。'),
                ('合并重复对象', '前后都谈 the screen，可将条件缩为 If wiped with a soft cloth，并让主句主语明确写成 the screen。'),
                ('核对时间与语态', 'will stay 指将来可能的结果；wiped 是被动分词，不把条件变成过去。若写 wiping，则会像屏幕自己去擦什么。'),
            ], 'If wiped with a soft cloth, the screen will stay clean.\n如果用软布擦拭，这块屏幕就能保持干净。', '还原为 If the screen is wiped ... 是理解被动与条件的检查方法；不是见到 -ed 就补 was。'),
            example('同一个完成阶段，换主语就换结构', '原创情境：技术员先检查传感器两次，然后把它装回设备。分别以技术员和传感器为主要谈论对象。', [
                ('以技术员为主语：主动检查', 'The technician checked the sensor.，执行者是 technician。突出先完成检查，用 Having checked the sensor twice。'),
                ('补第一句主线', '主句写 the technician fitted it back into the device。it 指 sensor，主语没有改变。'),
                ('以传感器为主语：接受检查', 'The sensor was checked twice.，sensor 是承受者。先时且被动的形式为 Having been checked twice。'),
                ('补第二句并核对对应', '主句写 the sensor was fitted back into the device。两部分都围绕 sensor，不要把前半改为 Having checked 而保留 sensor 作主语。'),
            ], 'Having checked the sensor twice, the technician fitted it back into the device.\nHaving been checked twice, the sensor was fitted back into the device.\n第一句强调技术员做了什么；第二句强调传感器经历了什么。', '先把“谁检查谁”写清，再把先后叠加上去。主动完成 having done 与被动完成 having been done 不能互换。'),
        ],
        [contrast('Encouraged by the note, Jun tried again.：Jun 受到鼓励', 'Having encouraged Jun, Mei returned to her work.：Mei 先鼓励 Jun', '不是用完成与否二选一，而是先查谁对谁做动作，再查先后。'),
         contrast('Although damaged, the radio still worked.：受损状态中的让步', 'Damaged by the storm, the radio needed repair.：受损造成维修需求', '分词形式相近，逻辑关系仍需由连词及上下文解释。')],
        ['“动作完成”从来不足以证明主动的做作业动作可单用 Finished 作状语。', '不要漏掉 having been done 中的 been；having checked 与 having been checked 的主体关系相反。', '普通无明示主体的主语相关分词状语，其逻辑主语若与主句主语不一致，就重新组织句子或改用完整从句，不能仅移动逗号。'],
        ['先确定主句主语受到什么动作或处于什么状态。', '条件、原因、让步等逻辑独立检查，必要时保留连词。', '主动先时 having done；被动先时 having been done；别让先后替代语态判断。'],
    ),

    # 非谓语三选一判断流程
    'GRAM-0112': guide(
        '“三选一”只是课名里的入门简称，真实句子还可能需要完整谓语、being done 或 having been done。可靠流程不是数到一个动词就停，而是逐层确认结构、位置、搭配和动作关系。',
        [
            concept('第一层：按分句和并列关系找谓语', 'When the bell rang, Mei closed her book and left. 中 rang 属于 when 从句，closed 与 left 是共享 Mei 的并列谓语。一句话可以有多个限定分句，也可以有并列谓语；不能用“一句话只准一个谓语”决定空格。'),
            concept('第二层：空位承担什么工作', '若缺一个分句的主要陈述，先构造完整谓语；若是希望/决定的内容，检查动词补足结构；若紧随介词，考虑 -ing 内容；若说明哪个人/物，找被修饰名词；若补充整个事件，再辨目的、伴随、原因等状语关系。'),
            concept('第三层：先搭配与功能，再问主动被动', 'hope to be selected 中 hope 决定不定式结构，主语被选再决定 be selected。不是看“被动”就只填 selected，也不是看“主动”就直接填 selecting。名词、介词、动词和形容词的实际搭配都可能限制形式。'),
            concept('第四层：给相关动作排序，而非套绝对时态', 'having completed 表主动且相对先完成；being repaired 表正在被动过程；to be repaired 可表待完成的被动事项。-ing/-ed 不是绝对现在或过去标签；yesterday、tomorrow 等信息必须分配给它实际修饰的部分。'),
            concept('第五层：将答案放回整句复核', '用最简单的话解释“谁做什么、谁承受什么、为什么或何时”。如果解释不通，就回到职能与主体检查，而不是在三个形式间随意更换。语法允许多个答案且语义不同的句子，需要更多语境，不能硬造唯一答案。'),
        ],
        [
            example('and 后的动词不一定是非谓语', '原创句：The volunteers who checked the route yesterday returned this morning and marked the unsafe sections.\n按层说明 checked、returned、marked 的身份。', [
                ('切出定语从句', 'who checked the route yesterday 修饰 volunteers；who 作从句主语，checked 是该从句谓语。yesterday 属于检查路线的事件。'),
                ('找到主句主干', 'The volunteers returned this morning and marked the unsafe sections. 中 volunteers 是主语，returned 与 marked 由 and 连接，共享这个主语。'),
                ('拒绝错误的“只能一个谓语”规则', '已经有 checked 不妨碍主句有 returned；已经有 returned 也不妨碍并列 marked。若改为 and marking，当前两个并列过去时动作的结构就被破坏。'),
                ('还原完整句意', '这些志愿者昨天查过路线，今天上午返回并标出不安全路段。三个动词各自有清楚归属，无需强行变成非谓语。'),
            ], 'checked：定语从句谓语；returned 和 marked：主句中共享主语的并列谓语。\n整个句子可以合法地出现这三个限定动词。', '看到 and/but/or 或 who/when/because 等连接线索，先判断它连的是分句、谓语还是别的成分；别只按动词总数作答。'),
            example('被动答案可能不止一个词', '原创情境：Kai 尚未收到结果，他希望被选为校园导游。完整表达：Kai hopes ___ as a campus guide.（select）', [
                ('确认主句已有完整谓语', 'Kai hopes 是主句骨架；空格补充“希望的内容”，不是再给 Kai 添加一个无连接的过去时谓语。'),
                ('用搭配确定外形', 'hope 后在此结构中接 to do，因此先得到 to + 动词结构，而不是 selected/ selecting 直接跟 hopes。'),
                ('用主体关系决定语态', 'Kai 不是选别人，而是希望自己被选，select 的承受者是 Kai，所以在不定式内部使用 be selected。'),
                ('检查语境与完整句', 'to be selected 表希望获选，不说明现在已成功；这与尚未收到结果相容。整个空应写 to be selected，不能只写 selected。'),
            ], 'Kai hopes to be selected as a campus guide.\nKai 希望被选为校园导游。', '同理，avoid being selected 与 hope to be selected 的外层形式不同：先由 avoid/hope 决定 -ing/to do，再由被动关系决定内部结构。'),
        ],
        [contrast('The bridge was repaired last month.：需要完整被动谓语', 'The bridge repaired last month is open again.：repaired ... 作定语', '有没有完整主句、该动词属于哪里，比“桥是被修的”更先决定答案层级。'),
         contrast('The students left to catch the bus.：目的', 'The students left, carrying their posters.：伴随', '两者都由学生主动做，仍然因为功能不同而选择不同形式。')],
        ['不要把标点当连接词：逗号本身不能随意连接两个独立主谓句。', '不要强迫所有空格只在 doing/done/to do 三个单项之间选择。', '只找到主动或被动，还没有完成搭配、逻辑关系和完整形式检查。'],
        ['分句与并列关系 → 空位职能 → 搭配限制 → 主体与语态 → 相对先后。', '答案写完整，再用一句中文还原动作关系。', '语境不足时承认不同形式会带来不同意思，不伪造唯一规则。'],
    ),

    # 非谓语高频错误清单
    'GRAM-0113': guide(
        '改错最有用的不是把 doing 换成 done，而是找出哪条关系断了：谁在做、句子缺不缺谓语、动词怎么搭配、否定到底管什么。下面把常见错误当成可修复的结构问题来读。',
        [
            concept('错误一：把“做完了”当作过去分词通行证', 'Finished his homework, Bo went downstairs. 若要说 Bo 主动做完作业，这样写不成立。用 Having finished his homework, Bo ...，或保留 After Bo finished ...。finish 后保留 homework 作对象，更能看出 Bo 是执行者；“完成”不能代替主动被动分析。'),
            concept('错误二：动作找错了主人', 'Walking through the garden, the flowers smelled sweet. 似乎是 flowers 在走。若走的是 I，应写 Walking through the garden, I noticed the sweet smell of the flowers.；也可用 As I walked ... 保留完整从句。不是看见句首分词就固定改主句主语，而是先还原原意。'),
            concept('错误三：串起两个谓语却没有连接', 'She opened the case, she took out a map. 在基础规范书面表达中，这样只用逗号连接两个独立句需要修复，可加and、改句号或用分号；也可合并为opened ... and took ...；若要写伴随，可另选合适的 -ing 结构，但意思可能变化。改错必须保留动作先后与主次，不能把加 -ing 当唯一修法。'),
            concept('错误四：漏助动词、错搭配、乱放否定', 'The files stored safely. 若要表达“文件被安全存放”，需要 are/were stored；the files stored safely in the cabinet ... 若作为名词加修饰，还需主句谓语。另查 decide to do、avoid doing、be made to do；not doing 与 did not do 的否定作用层级不同。'),
            concept('别把合法的独立结构一并判错', 'The weather improving, we resumed the walk. 中 weather 是 improving 的明示主体，这是独立结构；它不要求 weather 等于 we。无明示主体的普通动作状语需要合理接到主句主语，而独立结构、固定评注语和句尾事件结果有各自规则，不能用一句“必须同主语”清除所有情况。'),
        ],
        [
            example('修正 Finished 后先讲清为什么', '原创待修改句：Finished her homework, Sora packed her schoolbag.\n原意：Sora 先完成自己的作业，然后收拾书包。', [
                ('恢复两个完整动作', 'Sora finished her homework. Sora packed her schoolbag. 两个动作都由 Sora 主动完成；homework 承受 finish。'),
                ('确认错误不是过去时间', '原句 Finished 作开头状语，却仍带 her homework，并想表示 Sora 主动完成。这不能靠“做完了”许可；错在非谓语形式与主动关系不符。'),
                ('同时表达主动与先完成', '用 Having finished her homework，having + 过去分词表达相对先完成；主句保持 Sora packed her schoolbag。'),
                ('保留一种直白替代', 'After Sora finished her homework, she packed her schoolbag. 也准确；有 after 明示先后，不必为了改错强制使用完成分词。'),
            ], 'Having finished her homework, Sora packed her schoolbag.\n也可写：After Sora finished her homework, she packed her schoolbag.\n两种都保留“她主动完成作业在先，收拾书包在后”。', '不要推广为“finished 永远不能句首”；Finished ahead of schedule, the model was ready for the exhibition. 可表示模型提前被制作完成，结构和本例不同。'),
            example('一处悬垂与一处独立结构，不能一起判错', '原创句甲：Walking along the canal, a loose board caught my eye.\n原意是“我沿运河走，注意到一块松动的木板”。\n原创句乙：The light fading, we returned to the village.', [
                ('检查甲句隐藏的执行者', 'Walking 没有明说主体，按普通动作状语会接到主句主语 a loose board，但木板没有沿运河走，原意被错配。'),
                ('按原意修复甲句', '让真正行走的人 I 做主句主语：Walking along the canal, I noticed a loose board.；或写 As I walked along the canal, a loose board caught my eye.。'),
                ('检查乙句是否真缺主体', 'The light 已是 fading 的明确主体；we 是 returned 的主体。乙句是光线渐暗背景下的独立结构，不是把 we 错接到 fading。'),
                ('为基础写作提供更直白表达', '乙句可改为 As the light faded, we returned to the village.，更容易看清两个主体；这是表达选择，不是原句必须纠错。'),
            ], '甲需修正为：Walking along the canal, I noticed a loose board.\n乙可保留：The light fading, we returned to the village.\n乙有自己的主体 light，甲的 Walking 才发生了主人错配。', '先问“前面的动作是否已经明说了主体”，再检查是不是悬垂；单看主句名词不同会误判独立结构。'),
        ],
        [contrast('Not knowing the address, I called Lea.：因为不知道而打电话', 'I did not call Lea to ask for the address.：否定的是打电话问地址', 'not 的位置决定它否定哪层动作；改错不能只调整词尾。'),
         contrast('The guests arrived and sat down.：两个并列谓语', 'The guests sat down, chatting quietly.：坐下时的伴随画面', '增加连接词与改成非谓语是两种结构选择，要看哪一种保留原意。')],
        ['不要只在答案旁写“主动 doing，被动 done”；必须写出具体谁做谁受。', '不要修好词形却丢掉句子的主要谓语或改变否定范围。', '不要把宾格出现在 -ing 前、带独立主体的分词结构等真实用法一概打成语法错误；需查结构与语域。'],
        ['先把原意拆成简单完整句，找每个动作的主体和对象。', '再查连接、搭配、语态、先后和否定五个位置。', '能保留清楚从句时不必强行缩句；正确传意比形式复杂更重要。'],
    ),

    # 动名词复合结构与完成式
    'GRAM-0114': guide(
        '“我介意关窗”与“我介意你关窗”差别在谁关窗。给 -ing 加上执行者，就能把“某人做某事”整块放进句子；再加 having，能够强调这件事比另一个动作更早。',
        [
            concept('给整件事补上自己的执行者', 'Your checking the list saved us time. 中 Your checking the list 整体作主语，checking 的执行者是 you；大句评价的是“你核对名单”这件事。my/your/his/her/their 或名词所有格常可标出这一关系，不是只表示拥有某个物品。'),
            concept('所有格与宾格：有语域选择，不是一律对错', 'Would you mind my opening the curtain? 较正式；Would you mind me opening the curtain? 也是常见标准用法，尤其在会话中。作主语时，His arriving early was helpful. 是正式书面语稳妥选择；宾格式在口语中也可见。不能说介词后永远只准所有格，也不能把任何宾补中的 him 都随意改成 his。'),
            concept('having done：强调相对更早，不创造过去时', 'Nora admitted having moved the sign. 表示先移动标牌，后承认。admitted moving the sign 在这个语境中也能表达同样先后，因为“承认”已提供回顾关系。having done 使先时更明确，但不是所有过去发生的动作都必须用完成式。'),
            concept('being done 与 having been done：先分被动，再分先后', 'She dislikes being interrupted. 谈被打断这一经历，未必指此刻进行；She complained about having been interrupted twice. 强调抱怨之前已被打断两次。having been done 包含完成与被动；不能省 been 后仍声称是被动。'),
            concept('同样 having done，句中工作可能不同', 'He regretted having missed the train. 中 having missed ... 是 regretted 的内容，本课按动名词用法讲；Having missed the train, he called a taxi. 中它说明主句事件的背景，是分词状语。形式相同不代表成分相同，要看整块出现的位置和作用。'),
        ],
        [
            example('从“你来得早”变成“这件事很有帮助”', '原创情境：你提前到场，让我们来得及检查所有灯。把“你提前到场”放到主语位置，并解释正式和会话表达。', [
                ('先写出要谈的整件事', 'You arrived early. 是完整事件；现在要把它作为“有帮助”的主语，可用 your arriving early 整体表达。'),
                ('安排外层评价', 'Your arriving early was helpful. 中 was helpful 评价的是一个到场事件；不是 your 或多个 lights 决定谓语形式。'),
                ('补出帮助的具体内容', 'We had time to check all the lights. 说明这件事为什么有用，比只写 helpful 更完整。'),
                ('辨认语域边界', '在正式说明中用 Your arriving early ... 很稳妥。对话里 You arriving early ... 也可能出现，但不能据此规定所有 -ing 前只能用主格；本句选择所有格以保持书面表达一致。'),
            ], 'Your arriving early was helpful: we had time to check all the lights.\n你提前到场很有帮助，让我们来得及检查所有灯。', '在 Would you mind my/me opening the curtain? 中，my 较正式，me 在会话中常见；两者都指“我拉开窗帘”，不要误判成一个允许、一个禁止。'),
            example('先被排除，再抱怨：完成与被动叠加', '原创情境：Ada 昨天发现自己已被排除在讨论之外，后来为这件事提出抱怨。用 complained about 表达，并对比主动遗漏别人。', [
                ('先确定介词后的内容', 'complained about 后面要说抱怨什么；这里用 -ing 结构。若直接接 having ...，having 是 -ing 外形，不用 to have。'),
                ('核对 Ada 是做者还是承受者', '是别人把 Ada 排除，所以她承受 leave out；被动是 being left out，而不是 leaving someone out。'),
                ('再叠加先后关系', '被排除发生在抱怨之前，为强调这点写 having been left out of the discussion。left 是 leave 的过去分词，been 不能漏。'),
                ('用主动句作反向核对', 'Ada admitted having left Ben out of the discussion. 中 Ada 自己遗漏 Ben，主动先时用 having left，没有 been，且 left 后接宾语 Ben。'),
            ], 'Ada complained about having been left out of the discussion.\nAda 抱怨自己此前被排除在讨论之外。\n对比：Ada admitted having left Ben out of the discussion.（她承认此前遗漏了 Ben。）', '若上下文已经把先后说清，complained about being left out 也常成立；完成式强调先时，不是唯一正确答案。'),
        ],
        [contrast('I appreciate your helping us.：所有格，较正式', 'I appreciate you helping us.：非所有格，日常表达常见', '先确认是在谈“你帮忙这件事”，再选择合适语域；不要伪造一律禁止宾格的规则。'),
         contrast('She denied having copied the note.：她否认自己此前抄过', 'She disliked being copied.：她不喜欢自己被模仿', 'having done 突出先时主动；being done 表被动事件，两者不能仅凭中文有“已经/正在”决定。')],
        ['所有格前的代词用 my/your/her/their，不用 mine/yours/hers/theirs 直接替代。', '过去动作不一定强制用 having done；admit/deny 等动词及上下文常已显示先后。', 'being done 作为动名词时不必表示正在；having been done 则明确突出先于参照动作的被动经历。', '宾补 see him running 中 him 是被看见的人，不因本课学过所有格就机械改为 see his running 来表达同一画面。'],
        ['先问 -ing 这件事由谁做，是否需要明示执行者。', '所有格与非所有格要结合位置、结构与正式程度，不武断判错。', '主动/被动与一般/完成分两次判断，最后确认整块是主语、宾语还是状语。'],
    ),
}


NONFINITE_SOURCES = [
    {
        'title': "British Council · 'to'-infinitives",
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/infinitives',
        'scope': 'GRAM-0102、0103、0105：不定式补足结构、it + 评价、for/of 与目的表达；教学场景及推理原创。',
    },
    {
        'title': 'Cambridge English Grammar Today · It',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/it',
        'scope': 'GRAM-0102：it 先占主语或宾语位置、后续从句说明内容；不将所有 it 混称为同一结构。',
    },
    {
        'title': 'Cambridge English Grammar Today · Infinitives with and without to',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/infinitives-with-and-without-to',
        'scope': 'GRAM-0103、0104：带 to 与不带 to 的不定式、常见搭配以及 help 的两种形式；例句另行原创。',
    },
    {
        'title': 'Cambridge English Grammar Today · Make',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/make',
        'scope': 'GRAM-0104：使役 make 的主动结构使用裸不定式，被动结构使用 to-infinitive；不推广到全部动词。',
    },
    {
        'title': 'Cambridge English Grammar Today · Let, let’s',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/let-let-s',
        'scope': 'GRAM-0104：let 的许可意义及其被动表达通常改用 be allowed to；原创改写示范。',
    },
    {
        'title': 'Cambridge English Grammar Today · Hear, see, etc. + object + infinitive or -ing',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/hear-see-etc-object-infinitive-or-ing',
        'scope': 'GRAM-0104：感官动词后完整事件视角与过程视角的区别；不作过度绝对化解释。',
    },
    {
        'title': 'Cambridge Dictionary · Only to do something',
        'url': 'https://dictionary.cambridge.org/dictionary/english/only-to-do',
        'scope': 'GRAM-0105：only to 引出的意外结果；全部人物与情境原创，不照搬词典例句。',
    },
    {
        'title': 'Cambridge English Grammar Today · For + -ing',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/for-or-to',
        'scope': 'GRAM-0105：物品用途的 for + -ing 与人的行动目的 to + infinitive；原创对比。',
    },
    {
        'title': 'Cambridge English Grammar Today · Too',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/too-enough',
        'scope': 'GRAM-0105：too + 形容词/副词 + to-infinitive 的程度关系；例句原创。',
    },
    {
        'title': 'Cambridge Dictionary · Avoiding common errors with the word enough',
        'url': 'https://dictionaryblog.cambridge.org/2016/05/25/avoiding-common-errors-with-the-word-enough/',
        'scope': 'GRAM-0105：enough 的位置及其后不定式结构，区别于行动目的。',
    },
    {
        'title': "British Council · '-ing' forms",
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/ing-forms',
        'scope': 'GRAM-0106、0108：-ing 整块作主语、动词或介词后的内容、名词后修饰及内部保留动词结构。',
    },
    {
        'title': 'Cambridge English Grammar Today · Clauses: finite and non-finite',
        'url': 'https://dictionary.cambridge.org/us/grammar/british-grammar/clauses-finite-',
        'scope': 'GRAM-0108、0109、0111：非限定形式的时间依赖语境、名词后非谓语修饰、连词后的缩略结构。',
    },
    {
        'title': 'Cambridge Dictionary · Fallen',
        'url': 'https://dictionary.cambridge.org/us/dictionary/english/fallen',
        'scope': 'GRAM-0109：fallen 作名词前修饰语表达落地后的状态，不据此泛化为所有主动完成动作都可用 done。',
    },
    {
        'title': 'Cambridge English Grammar Today · Fall or fall down?',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/fall-or-fall-down',
        'scope': 'GRAM-0109：fall 的不及物用法与 fell/fallen 词形，支撑落叶不是被动受事的解释。',
    },
    {
        'title': 'British Council · Participle clauses',
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/c1/participle-clauses',
        'scope': 'GRAM-0110、0111、0113：分词状语的主动、被动、先时与事件结果关系；团队答复也说明带独立主体的结构；例句原创。',
    },
    {
        'title': 'Geoffrey K. Pullum · Non-Finite Clauses',
        'url': 'https://pullum.ppls.ed.ac.uk/grammar/nonfiniteclauses.html',
        'scope': 'GRAM-0110、0113：无主语附加语的解释与悬垂问题；不把常见主句主体关联绝对化。',
    },
    {
        'title': 'Cambridge English Grammar Today · Finite and non-finite verbs',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/finite-and-non-finite-',
        'scope': 'GRAM-0112、0113：限定与非限定形式区分；原创多分句、并列谓语分析及完整形式复核。',
    },
    {
        'title': 'Cambridge University Press · A Student’s Introduction to English Grammar, Non-Finite Clauses',
        'url': 'https://www.cambridge.org/highereducation/books/a-students-introduction-to-english-grammar/EB0ABC6005935012E5270C8470B2B740/non-finite-clauses/8C8CCC879F04B8B2014746C2804A3CAA',
        'scope': 'GRAM-0114：出版社公开章节摘要支持非谓语从句可带所有格或宾格代词主体；未声称读取付费全文。',
    },
    {
        'title': 'Cambridge English Grammar Today · Mind',
        'url': 'https://dictionary.cambridge.org/us/grammar/british-grammar/mind',
        'scope': 'GRAM-0114：mind 后的 -ing 结构及非所有格代词主体的实际用法；原创例句说明语域差别。',
    },
    {
        'title': "British Council · Verbs followed by '-ing' or infinitive, usage discussion",
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/a1-a2/verbs-followed-ing-or-infinitive?page=2',
        'scope': 'GRAM-0114：LearnEnglish Team 对 admit doing / admit having done 的说明；先后已清楚时完成式并非强制。',
    },
]
