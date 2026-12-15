"""Additional original, explain-first English guides for existing course IDs.

The worked texts, scenarios and writing models are original demonstrations.
Reference links check language rules; they do not imply teacher review.
"""

from .teaching_guides import concept, example, contrast, guide


EXTRA_GUIDES = {
    'GRAM-0005': guide(
        '“她每天走路上学”和“她昨天走路上学”都在说走路，但镜头不同：前一句介绍平常的情况，后一句记录过去的一次经历。先分清这个意思，再变动词。',
        [
            concept('一般现在时：介绍习惯或目前成立的情况', '一般现在时常说反复发生的事、一般事实或目前的状态。Lin walks to school. 是说她平常怎样上学，不等于她此刻正在走。一般现在时也不等于永远不变：一个人目前的工作、住处以后仍可能改变。'),
            concept('一般过去时：把事情放进过去的时间范围', '一般过去时可以说过去的一次事件，也可以说过去一段时间的习惯或状态。Last term, Lin walked to school every day. 虽有 every day，整个习惯仍属于上学期，不能机械用现在时。过去时间有时由上一句提供，不必句句出现 yesterday。'),
            concept('肯定句先分 be 和普通动词', '现在的 be 用 am/is/are，过去用 was/were。普通动词在一般现在时中，第三人称单数通常加 -s/-es；过去时用过去式，如 carry → carried、take → took。不要把 Lin walks 写成 Lin is walks。'),
            concept('否定和疑问：助动词变了，后面回原形', '普通动词用 do/does/did 帮忙：She does not walk. / Did she walk? does 已表示第三人称单数，did 已表示过去，所以后面不再加 -s 或用过去式。be 则直接加 not 或提前：She was not late. / Was she late?'),
        ],
        [
            example('同一个人，平常和某一天分开说', '原创情境：Maya usually takes the bus to the art centre. Last Sunday, she walked there because the bus service stopped early.\n分解：为什么前一句是 takes，后一句是 walked？', [
                ('先定两个时间范围', 'usually 所在句介绍现在的惯常出行方式；Last Sunday 把第二句放进已经过去的星期日。两个句子可以使用不同时态。'),
                ('再认出各句动作', '第一句主语 Maya 为第三人称单数，take 在一般现在时变成 takes。第二句记录步行和公交提前停运，两件事都属于那次过去经历。'),
                ('组成句意并检查理由', 'takes 是“平常乘车”；walked 是“那天步行”；stopped 说明过去那次选择的原因。不能因通常乘车就抹掉这次例外。'),
            ], 'Maya usually takes the bus ... Last Sunday, she walked ... because the bus service stopped early.\n意思：Maya 平常乘公交去艺术中心，上周日因公交提前停运而步行前往。', '遇到 usually、often、every day，先问这个习惯发生在“现在”还是“过去某段时间”。时间词要跟它所在的完整语境一起读。'),
            example('否定句为什么不用 missed？', '原创情境：昨天 Ben 赶上了火车。用 miss 写出否定陈述，再用 catch 写出一般疑问句。\n要表达：Ben 昨天没有错过火车。他赶上火车了吗？', [
                ('定位过去时间', 'yesterday 明确限定这次出行在过去，普通动词否定和疑问都需要 did。'),
                ('把时态放到助动词上', '否定用 did not，后面 miss 保持原形；疑问把 Did 放在 Ben 前，后面 catch 也保持原形。'),
                ('核对肯定回答的词形', '若直接陈述他赶上了，用 Ben caught the train.；若作简短回答，用 Yes, he did.。caught 不与 did 叠加。'),
            ], 'Ben did not miss the train yesterday.\nDid Ben catch the train?\nYes, he did.', '同理：Does Ben take the train every day? 中用 take；Ben takes the train every day. 中才用 takes。先看有没有 do/does/did。'),
        ],
        [
            contrast('She practises every evening.：现在的习惯', 'She practised every evening last winter.：过去一段时间的习惯', '“经常”并不自动等于一般现在时，要确定习惯所在的时间范围。'),
            contrast('He was not ready.：be 直接加 not', 'He did not prepare.：普通动词借助 did', '先识别谓语类别；不要写 did not was 或 did not prepared。'),
        ],
        ['一般现在时不等于“此刻正在做”，后者通常需要进行时。', '叙事中时间可能承接上文，不要只凭某一句没有时间词就改用现在时。', '疑问和否定里出现 does/did 后，别给后面的主要动词重复加时态或人称变化。'],
        ['先定现在的习惯/状态，还是过去的事件/习惯。', '再分 be 与普通动词，最后检查肯定、否定和疑问的完整形式。'],
    ),

    'GRAM-0006': guide(
        '进行时像把视频暂停在某一帧：现在或过去的那个时刻，什么活动正在展开？“正在”看的是过程，不自动告诉我们最后做完没有。',
        [
            concept('形式要有两部分：be + -ing', '现在进行时用 am/is/are + -ing；过去进行时用 was/were + -ing。The students are drawing. 中 are 表示现在及复数，drawing 表示动作过程。只写 students drawing 不能在这里构成完整的独立陈述句。'),
            concept('现在进行：此刻或目前阶段的活动', '可以是说话当下正在做，也可以是目前一段时期的临时活动。例如这周在准备展览，不表示吃饭睡觉时都在准备。现在进行时还可以配将来时间说明已经安排好的活动，如 We are meeting the guide tomorrow.，要靠上下文区分。'),
            concept('过去进行：过去参照点上的过程', 'At six yesterday, I was packing. 是把镜头放在昨天六点。若另一个事件在此时发生，常用过去进行时交代背景、一般过去时交代那个事件。但事件发生不一定真的使背景动作停止。'),
            concept('状态动词要按具体意思判断', 'know、belong、understand 等表达状态时通常不用进行时；I know the answer. 不说 I am knowing the answer.。think 表“认为”常用一般时，表“正在思考”可以用进行时，不能给一个单词所有意思贴同一个标签。'),
        ],
        [
            example('不在“这一秒”也能用现在进行时', '原创情境：Our class is preparing a small exhibition this week. Right now, two students are checking the labels, and I am arranging the photos.\n讲解目标：识别一个阶段和此刻两个层次。', [
                ('找目前阶段', 'this week 和展览准备的情境说明这是近期展开的活动。is preparing 不要求全班每一秒都在做准备。class 在这里作为一个班级整体，用 is。'),
                ('拉近到眼前动作', 'Right now 后是此刻：two students 为复数，配 are checking；I 配 am arranging。arrange 去掉词尾不发音的 e，再加 -ing。'),
                ('解释过程而不补结局', '这段只说准备、核对和摆放正在进行，不能推成所有标签已经检查完或展览已经开放。'),
            ], '这周我们班在筹备一个小展览。此刻两名学生正在核对标签，我正在摆放照片。三个完整谓语分别是 is preparing、are checking、am arranging。', '将来安排也可能使用同样形式：We are opening the exhibition on Monday. 要结合 on Monday 和安排语境理解，不能只看到 are opening 就翻成“现在正在开幕”。'),
            example('一个过程里发生了另一个事件', '原创情境：At 7:30 yesterday evening, Rui was repairing his model boat when his younger sister phoned him. He answered the call and then returned to the boat.\n讲解目标：修理是否已结束？电话是否一定使修理永久中断？', [
                ('把镜头放到过去', '昨天晚上 7:30 是过去参照点，修理在那时正在展开，所以用 was repairing。'),
                ('区分背景和推进事件', 'phoned 是这个过程中发生的一次来电；answered 和 returned 接着推进故事，使用一般过去时。'),
                ('用后文确定影响范围', 'returned to the boat 明确说他后来又回去处理模型。was repairing 本身不保证修好了；when 本身也不表示此事永远停止了。'),
            ], 'Rui 当时正在修模型船，妹妹给他打来电话。他接听后又回去继续处理模型。背景是 was repairing，来电和后续事件是 phoned、answered、returned。', '分析 when/while 句时，先讲清哪个动作是过程、哪个事件落在其中。不要死背“when 后一定短动作”或“while 后一定同一种时态”。'),
        ],
        [
            contrast('I read after dinner.：一般习惯', 'I am reading a travel book this week.：近期正在进行的活动', '一般时介绍惯常情况，进行时选择过程或临时阶段。'),
            contrast('I thought the idea was useful.：当时认为', 'I was thinking about the idea.：当时正在思考', '同一个动词换了具体意思，是否适合进行时也会改变。'),
        ],
        ['不要遗漏 be，也不要写成 is draw 或 was repaired 来表示主动“正在画/修”。', '进行时没有交代结果时，不自行推断完成或失败。', '不要把所有现在进行时都当成现在这一刻，也不要认为所有含 when 的句子只有一种时态搭配。'],
        ['先找参照点，再判断是否在描写一个展开中的过程。', '完整写出 be + -ing，核对主语、时间和动词的具体含义。'],
    ),

    'GRAM-0008': guide(
        '过去完成时需要一个“过去的观察位置”。你站在那次到达、发现或决定的时刻，再回头看更早的事，才知道 had + 过去分词为什么出场。',
        [
            concept('找过去参照点，不只是找两个过去动作', 'By the time Leo arrived, ... 中 arrived 提供观察位置。过去完成时描述相对这个位置更早发生的事情，或一直延续到该位置的状态。没有过去参照背景时，仅仅“很久以前发生”不构成使用理由。'),
            concept('结构固定为 had + 过去分词', '各人称都用 had：I had seen / she had seen / they had seen。否定为 had not seen；疑问为 Had she seen ...?。see 的过去式是 saw，过去分词是 seen，不写 had saw。'),
            concept('“完成”也能表达截至那时的持续状态', 'When I changed schools, I had known Mei for three years. 是站在转学时回看相识的三年，不表示认识这件事在转学时必然结束。要同时理解参照点和持续范围。'),
            concept('按顺序叙述不必每句都用过去完成', 'He checked the address and called the driver. 顺序清楚的一连串过去事件，一般过去时就能叙述。过去完成时常用于向前补背景、解释先前原因或强调某过去时点前已发生，不是“前一个动作统一加 had”。'),
        ],
        [
            example('到达时，名牌为什么已经放好了？', '原创情境：The visitors arrived at nine. The classroom looked ready because our class had placed a name card on every desk before their arrival.\n讲解目标：区分到达、观察和更早的准备。', [
                ('找到观察位置', 'The visitors arrived at nine. 让我们站在九点来访者到达这一过去时刻。looked ready 是当时看到的状态。'),
                ('把更早的原因接上', '放名牌发生在来访者到达之前，也解释为什么教室当时看起来已经准备妥当。不是把准备放到现在之前就够了，而是放在那次到达之前。'),
                ('写出过去完成形式', 'place 的过去分词是 placed，主语 our class 后用 had placed；所有人称这里都用 had，不因 class 单数改成 has。'),
            ], 'had placed 表示“在来访者那次到达之前已经放好”。时间关系：放名牌 → 来访者九点到达并看到布置。', '如果单独介绍准备时间，可以说 Our class placed the name cards at eight yesterday.。过去完成时要服务于过去参照关系，不能取代一切过去式。'),
            example('认识四年，是从哪一点往前数？', '原创情境：When Eva joined the school orchestra in 2024, she had known its leader for four years. They first met in 2020.\n讲解目标：解释 had known 的时间范围。', [
                ('确定锚点', 'joined 和 in 2024 把参照点固定在 2024 年加入乐团时。'),
                ('读出延续关系', '从 2020 年相识到 2024 年加入乐团，认识的状态已持续四年；for four years 不是从现在往前算。'),
                ('核对动词与可得结论', 'know 表状态，用 had known；后面的 met 直接记录 2020 年那次相识。句子没有说他们 2024 年以后不再认识。'),
            ], 'Eva 在 2024 年加入学校乐团时，已经认识团长四年。had known 以 joined 的过去时点为参照；met 记录独立的过去事件。', '同一个 for four years 可以配不同时间视角：have known 从现在回看，had known 从过去某点回看，不能仅凭 for 选时态。'),
        ],
        [
            contrast('I have saved the file.：从现在回看', 'I had saved the file before the computer stopped.：从过去故障时回看', '先问观察位置是现在还是过去，再选 have/has 或 had。'),
            contrast('She opened the box and counted the cards.：按顺序推进', 'She found that someone had counted the cards.：补出更早的事件', '动作先后不等于必须用过去完成时，要看叙述是否回到更早层。'),
        ],
        ['“过去的过去”不能只背口号，要能指出具体或上下文中的过去参照点。', 'had 后用过去分词，别写 had went、had wrote。', '过去完成不一定表示状态在参照点彻底结束；结束与否要看后文。'],
        ['找过去锚点 → 排相对顺序/持续范围 → 选 had + 过去分词。', '一条顺序清楚的过去叙事可使用一般过去时，不要到处补 had。'],
    ),

    'GRAM-0011': guide(
        '主被动先问一句：句子开头的对象，是在做这个动作，还是被别人这样处理？“志愿者检查箱子”和“箱子被检查”说的是同件事，只是把镜头对准了不同对象。',
        [
            concept('主语的角色比“人或物”重要', 'The robot carries the boxes. 中机器人虽然不是人，却主动搬运，用主动；The students were invited. 中学生是人，却是被邀请的对象，用被动。不能用“主语是物”直接决定被动。'),
            concept('被动的核心是 be + 过去分词', '一般现在时：is/are checked；一般过去时：was/were checked。要说正在被检查，可用 is/are being checked；要说已经被检查，可用 has/have been checked。过去分词保持 checked，时间和形式变化由前面的助动词组合承担。'),
            concept('被动为什么有用，by 是否必须', '当执行者不明、不重要，或要继续讨论同一个受事对象时，被动能把信息接顺。The tickets were checked. 已可成句；只有确实需要说明执行者时才加 by the staff，不必每个被动句都补 by someone。'),
            concept('先确认动词允许这种被动', '普通及物用法通常可以把宾语变为被动主语。happen、arrive、take place 这类不及物用法没有可这样转换的宾语，不能写 was happened 或 was arrived。表示状态的 be + 形容词也不都等于动作被动，要结合意思。'),
        ],
        [
            example('把检查者换到幕后', '原创情境：The volunteers checked all the helmets yesterday.\n示范改写：以 All the helmets 开头，重点说头盔的检查情况，保留原来的时间。', [
                ('先分动作两端', 'the volunteers 是检查者，all the helmets 是被检查的对象；要以 helmets 开头，就需要让它作被动句主语。'),
                ('时间和数分别核对', 'yesterday 仍是过去；helmets 是复数，所以 be 用 were。check 的过去分词为 checked。'),
                ('保留必要信息', '写 All the helmets were checked yesterday.；如果检查者重要，可以加 by the volunteers。无论保留与否，都不能把 yesterday 改成现在完成时的时间范围。'),
            ], 'All the helmets were checked by the volunteers yesterday.\n所有头盔昨天都由志愿者检查过了。', '若换成单数 Every helmet，过去被动为 Every helmet was checked.。语态决定结构，主语单复数决定 be 的相应形式。'),
            example('物作主语，也可能主动行动', '原创情境：A small robot carries returned books to the desk. The books are then sorted by a librarian.\n讲解目标：为什么 carries 主动，而 are sorted 被动？', [
                ('不先看人和物，先看动作角色', '第一句 robot 是 carry 的执行者，它把书运到桌边，因此主动 carries；robot 单数，第三人称单数加 -s。'),
                ('第二句重新找角色', '第二句 books 是 sort 的承受者，librarian 才是分类的人。books 复数，用 are sorted。'),
                ('把两句连成流程', '两句描述图书归还后的通常流程，都用一般现在时；第一步以机器人为话题，第二步以书为话题，不必让两句语态相同。'),
            ], 'A small robot carries ... / The books are then sorted ...\n机器人运书是主动；书被管理员分类是被动。', 'The robot arrived at the desk. 中 arrive 也是主动，而且此用法不接被搬动的宾语。不能因为机器人是物就写 was arrived。'),
        ],
        [
            contrast('The workers are painting the door.：正在刷门，主动', 'The door is being painted.：门正在被刷，被动', '进行时被动需要 being，is painted 通常描述惯常动作或结果状态，不能自动表达正在施工。'),
            contrast('The meeting was organised yesterday.：有人组织会议', 'The meeting took place yesterday.：会议发生/举行', 'organise 可在这里转换被动，take place 不写成 was taken place。'),
        ],
        ['过去分词不能单独替代完整被动谓语：The books donated yesterday. 不能在此表达“书昨天被捐出”。', '现在完成时被动 has/have been done 不要漏掉 been。', '被动不是高级表达的必选项；若主动更清楚自然，就用主动。'],
        ['先找主语与动作的执行/承受关系，再确认动词用法。', '最后叠加时间、进行/完成视角和单复数，写完整谓语。'],
    ),

    'GRAM-0013': guide(
        '主谓一致最容易被中间的名词带偏。先把句子缩成“真正的主语 + 谓语”，再决定 is/are、has/have 或动词要不要加 -s。',
        [
            concept('看主语中心，别追最近的名词', 'The cover of these notebooks is blue. 说的是 cover，不是 notebooks。of、with、as well as 等引出的附加信息通常不把单数中心变成复数；先辨清整个主语短语在说一个什么。'),
            concept('哪些动词形式会体现单复数', '现在时普通动词有 she reads / they read；be 有 is/are 和 was/were；have 有 has/have。多数普通动词的一般过去式，如 she worked / they worked，本身不随单复数改变。不要给过去式再加 -s。'),
            concept('each、every 和 one 强调单个', 'Each student has a card. / Each of the students has a card. 中核心是每一个，所以用单数。One of the chairs is broken. 在说一把椅子；of 后 chairs 的复数形式不改变 one 的单数身份。'),
            concept('相似短语可能说的是不同对象', 'The number of ... 说“数量”这个整体，用单数；a number of + 复数名词表示“许多……”，用复数。两者都含 number，不能只靠这个词决定。'),
            concept('特殊连接和集合名词要另看结构', 'and 连接两个独立的人或物时通常用复数；either ... or / neither ... nor 在常见规范表达中与较近的主语成分一致。family/team 等集合名词还会受整体/成员视角及英美用法影响，不应把某个变体一律当错。基础句先把中心词找准。'),
        ],
        [
            example('中间有复数 boxes，为什么仍用 is？', '原创句：The list of items in the two boxes is on the desk.\n讲解目标：确定 is 的主语，而不是数整句出现了多少个东西。', [
                ('先找谓语和表位置的成分', 'is on the desk 说明某物在哪里。提问“什么在桌上？”得到 The list of items in the two boxes。'),
                ('找主语中心并括起修饰', '主语中心是 list，一张清单；of items 说明清单内容，in the two boxes 说明物品的位置。items 和 boxes 都在修饰信息里。'),
                ('缩句再还原', 'The list is on the desk. 成立，所以选 is。把修饰放回后仍是同一张清单，不因 boxes 离谓语近就换 are。'),
            ], 'is。意思是：那两只箱子里物品的清单在桌上。主语中心是单数 list。', '换成 The items on the list are in two boxes. 时，中心变为 items，才用 are。重点不是介词后有没有复数，而是谁在承担主语。'),
            example('“许多参加者”和“参加者人数”分开看', '原创句组：A number of students have offered to help. The number of helpers has reached thirty.\n讲解目标：解释 have 与 has 的不同。', [
                ('用中文明确谈论对象', '第一句谈的是许多学生做了志愿报名这件事；第二句谈的是志愿者“人数”达到三十。'),
                ('把数量表达换成容易理解的短语', 'A number of students 近似 many students，按复数理解；The number of helpers 近似 the total，按单数理解。'),
                ('完成助动词一致', '许多学生配 have offered；人数这一整体配 has reached。offered 和 reached 是过去分词，不负责在这里区分单复数。'),
            ], 'A number of students have offered ... / The number of helpers has reached ...\n前句主语相当于 many students，后句主语说的是一个数量。', '遇到数字 thirty 不要反过来让谓语变复数；谓语由前面的主语结构决定，不由补充结果的数字决定。'),
        ],
        [
            contrast('Each of the rooms has a window.：每一间', 'All of the rooms have windows.：所有房间', '同样出现 rooms，但 each 与 all 组织出的主语数不同。'),
            contrast('The singer and the pianist are ready.：两个人', 'The singer, together with the pianist, is ready.：主语是 singer', 'and 的并列与 together with 的附加信息不能混为一谈。'),
        ],
        ['不要让 of 后的复数名词“抢走”谓语一致关系。', '不要把“离谓语最近”推广为所有主谓一致的原则；它只适用于特定结构。', '集合名词有语境和语体差异，不凭一个孤立形式宣判错误。'],
        ['找完整主语 → 确认中心及数量表达 → 排除修饰干扰。', '再检查谓语中真正体现人称和数的部分。'],
    ),

    'GRAM-0203': guide(
        'that 与 what 不是两个随便替换的连接词。先把从句单独拎出来：里面已经把事情说完整，还是缺一个“什么/所……的东西”？这个缺口比中文里有没有“的”更可靠。',
        [
            concept('先看整段从句在外层干什么', '一个从句可以整体作主语、宾语或表语，像一个较长的名词性单位。I understood what the guide meant. 中 understood 后的一整段是宾语；不要因为从句内部也有动词，就把两个层次混在一起。'),
            concept('that 引出一个完整陈述的内容', 'I noticed that the door was open. 中 the door was open 自身成分完整；that 负责引出“门开着”这一内容，不在从句里充当主语或宾语。这里谈的是名词性从句中的 that，不是定语从句的 that。'),
            concept('what 自己在内部承担职能', 'what 可以表示“什么”或“所……的事物”。I noticed what was on the desk. 中 what 是 was 的主语；I kept what you wrote. 中 what 是 wrote 的宾语。what 已把事物和连接作用合在一起，通常不能再在前面重复加一个所修饰的名词。'),
            concept('成分检查要配合意思，不是万能二选一', '从句完整不代表一定用 that，还可能按意思需要 whether、when、why 等；缺名词性成分也可能需要 who、which 等。本课只比较表达完整陈述的 that 与承担“什么/所……”职能的 what。'),
            concept('从句用陈述语序，省略也有边界', 'I know what she needs. 保留 she needs 的陈述顺序，不写 what does she need。常见动词后的宾语从句中 that 有时可省，但 what 有成分作用不能直接省；句首 that 主语从句中的 that 也不能照搬宾语从句的省略办法。'),
        ],
        [
            example('“相信一件事”与“理解所说的话”', '原创句组：I believe that the guide checked the route. I understand what the guide explained.\n讲解目标：两个从句开头为什么不同？', [
                ('拆开第一句的从句', 'the guide checked the route 中 guide 是主语，checked 是谓语，the route 是宾语；陈述已经完整。外层 believe 接收这个陈述内容，用 that。'),
                ('检查第二句的缺口', 'the guide explained ... 在这里需要说明“讲解的内容是什么”。what 对应 the information that，同时在从句内部作 explained 的宾语。'),
                ('读出两句不同重点', '第一句相信导游检查过路线；第二句理解导游讲解的内容。不能用 that 去代替第二句所需的内容宾语，也不能在 explained 后再加 it 重复宾语。'),
            ], 'I believe that the guide checked the route.\nI understand what the guide explained.\nthat 引出完整陈述；what 指导游讲解的内容，并在从句内作宾语。', '先尝试把 that 后读成完整陈述，再尝试把 what 理解为“什么/所……的事物”。两个检查都必须保留原句语义。'),
            example('主语从句里的两个层次', '原创句组：That the team finished early surprised us. What the team built surprised us.\n讲解目标：找出哪一个词承担从句内部的宾语。', [
                ('先看外层骨架', '两句都是“一件事/一个事物 + surprised us”。surprised 是主句谓语，整个开头从句是主句主语。'),
                ('再看内部是否完整', 'the team finished early 表示团队提早完成，finished 在这里可独立使用，early 表时间；that 不填内部缺口。the team built ... 则要交代建造对象，what 承担该宾语。'),
                ('对照完整意思与省略限制', '前句让人惊讶的是“提早完成这件事”；后句让人惊讶的是“建出的东西”。句首 that 不能直接删成 The team finished early surprised us；what 也不能删掉。'),
            ], 'That the team finished early surprised us. = 团队提早完成这件事令我们惊讶。\nWhat the team built surprised us. = 团队建造的东西令我们惊讶。', '可以用 It surprised us that the team finished early. 把完整陈述放到后面；改写时仍要保留两个分句的连接，不能只把词搬来搬去。'),
        ],
        [
            contrast('the message that she sent：message 已在前面，后面修饰它', 'what she sent：直接指她发送的东西', '有明确先行词的定语从句一般不用 what；先判从句类型，再讨论 that/what。'),
            contrast('I know that she needs help.：知道一个完整情况', 'I know what she needs.：知道她需要什么', 'that 不在 needs 后作宾语；what 对应 needs 的对象。'),
        ],
        ['不要因为中文都能译成“……的”就互换 that 和 what。', '不要写 what she needs it，what 与 it 在这里重复宾语。', '不要把“从句完整选 that”用到所有连接词题，先核对语义与从句类型。'],
        ['外层看整个从句的职能，内层看主语、宾语等位置是否有缺口。', 'that 连接完整陈述；what 兼任内部成分，并表达“什么/所……的事物”。'],
    ),

    'GRAM-0205': guide(
        '“等他到了，我再开始”和“如果他到了，我就开始”看起来接近，却分别在给时间和条件。先听懂两件事的关系，再处理时态，比见到 when 或 if 就背口诀更稳。',
        [
            concept('时间从句：说明主句何时发生', 'when 表“当……时”，before/after 表先后，as soon as 强调“一……就……”，until 表某状态或动作持续到的界限。先用中文讲清时间线；until 与 before 不是同义词。'),
            concept('条件从句：给出结果成立的条件', 'if 表“如果”，unless 常表示“除非/如果不”，as long as 在条件用法中表“只要”。条件未满足时结果是否发生，要看完整句意，不能把“如果 A 就 B”反推为“只有 A 才 B”。'),
            concept('谈将来，状语从句通常用现在时形式', '在表示将来时间或开放条件的状语从句中，常用一般现在时，主句可用 will、can、祈使句等。Before you leave, check the lights. 的主句是祈使句，也成立，因此“主将从现”只是某种常见组合的简称，不是所有句子的硬格式。'),
            concept('when/if 还可能引出问题内容', 'I do not know when the bus will arrive. 是“不知道到达时间”，when 从句作 know 的宾语，不是在给某主句动作设时间。同理 if 表“是否”时不能照搬条件从句规则。先分句子职能，再决定能否用 will。'),
            concept('unless 与 not until 要整体翻译', 'We will wait until the door opens. 是等到开门；We will not enter until the door opens. 是直到开门才进入。unless 已带“除非/如果不”的条件意思，改成 if not 时要检查否定数量，不能无意识再加一个 not。'),
        ],
        [
            example('照片准备好，就发送链接', '原创情境：Tomorrow we will send the club members a link as soon as the photos are ready. If a photo is unclear, we will replace it first.\n讲解目标：说明两处现在时为何都在谈明天。', [
                ('圈出主句的将来安排', 'Tomorrow 和 will send / will replace 说明通知和替换是将来的安排。'),
                ('辨认两个从句各做什么', 'as soon as the photos are ready 给发送的时间界限；If a photo is unclear 给先替换的条件。它们都是状语从句，而不是询问一个未知答案。'),
                ('用现在形式承接将来意义', 'photos 复数配 are ready；a photo 单数配 is unclear。虽然谈明天，也不在这两个普通时间/条件从句中写 will be ready / will be unclear。'),
            ], 'as soon as the photos are ready / If a photo is unclear。\n明天照片一准备好就发链接；如果某张不清晰，则先替换它。', '主句也可改为 Please send the link as soon as the photos are ready.。从句选择与其将来时间功能有关，不要求主句必须出现 will。'),
            example('同一个 when，先判“何时”还是“当……时”', '原创对话：A: Do you know when the science bus will reach our school?\nB: No, but I will text you when it reaches the gate.\n讲解目标：两处 when 后时态为什么不同？', [
                ('看第一处依附哪个词', 'know 后需要“知道什么”的内容：科学活动车何时到校。when 引出的是未知时间这一问题内容，是宾语从句。'),
                ('看第二处说明哪个动作', '第二句主干 I will text you 已完整；when it reaches the gate 说明发消息的时间，是时间状语从句。'),
                ('分别选择形式并检查语序', '宾语从句中可用 will reach 表将来，保持 the science bus will reach 的陈述语序；时间状语从句用 reaches，it 第三人称单数加 -es。'),
            ], 'when the science bus will reach ...：不知道它何时到。\nwhen it reaches ...：等它到时就发消息。', 'I wonder if she will join us. 中 if 表“是否”；If she joins us, we will add another chair. 中 if 表“如果”。同一个词的不同职能不能共用一条时态口诀。'),
        ],
        [
            contrast('Wait until the lesson ends.：等候持续到结束', 'Do not leave until the lesson ends.：结束之前不离开', 'until 的意义要与主句动作及否定合起来看，不能两句都机械译成“直到才”。'),
            contrast('Unless it rains, we will play outside.', 'If it does not rain, we will play outside.', '在这个具体语境中二者都表达“不下雨就到外面玩”；不是 Unless it does not rain。'),
        ],
        ['“主将从现”只概括特定的将来时间/条件表达，不概括所有从句。', '不要把条件 if 的规则套给“是否”的 if，也不要把所有 when 都当时间状语。', 'will 在少数条件从句中能表达愿意、坚持等特殊意思；基础规则应写“通常”，避免背成任何 if 后绝不能有 will。'],
        ['先确定时间、条件还是宾语中的问题内容。', '再根据语境选时态，并逐项检查单复数、否定和事件先后。'],
    ),

    'READ-0005': guide(
        '段落主旨不是把最长的一句抄出来，也不只是找出现最多的名词。读完后要能说：“这一段围绕谁或什么，主要告诉我哪一件事？”',
        [
            concept('主题对象 + 主要陈述，才接近主旨', '“学校图书馆”只是话题，范围太空；“学校图书馆通过三项小调整方便学生找书”才说清本段的主要内容。概括时既要有谈论对象，也要有作者围绕它做出的核心说明。'),
            concept('细节各有任务：举例、原因、结果或对比', '出现 for example、because、as a result 等时，辨认后面是在支撑哪句话。一个有趣的数字或故事不一定就是主旨；多条细节若共同说明一个做法或变化，需要把它们归在同一个上位意思下。'),
            concept('主题句可能在开头、结尾，也可能没有明说', '段首常提供方向，但可能只是背景或旧问题；转折后、总结句或全段共同信息也可能承担核心。把候选主旨放回每一句，看是否能解释主要细节，不按固定位置押答案。'),
            concept('范围要刚好：不过窄，不过宽，不增补', '只概括一种方法会遗漏其他并列方法；写成“科技改变所有学校”又超出一个班级的小实践。主旨可以压缩细节，不能扩大对象、改变态度，或加上没有证据的效果。'),
        ],
        [
            example('三项改变共同在解决什么？', '原创段落：At Westfield School, students often struggled to find suitable books. The librarian added coloured labels to show reading levels. She also placed short book reviews beside the shelves and set up a table where students could exchange recommendations. These small changes helped students choose books with less confusion.\n词语提示：suitable 合适的；shelves 书架；recommendations 推荐。\n示范任务：概括全段主要内容。', [
                ('逐句写一个功能标签', '首句提出选书困难；第二句介绍分级颜色标签；第三句再介绍短书评和推荐交流台；末句总结小调整的效果。'),
                ('合并并列细节', '标签、书评、交流台是三项具体做法，不能只挑颜色标签当主旨。共同目的都是让学生更容易选到合适的书。'),
                ('用覆盖范围检验概括', '“图书管理员的小调整帮助学生选书”能覆盖问题、做法与结果；“学校增加了藏书量”文中未说；“图书馆的历史”也没有依据。'),
            ], '主旨：Small changes in a school library made choosing books easier.\n学校图书馆通过几项小调整，让学生更容易选书。', '遇到一段连续列出两三项做法，先找它们共同服务的对象和目的。概括可省略具体方法名，但不能省掉共同中心。'),
            example('没有主题句时，从共同信息归纳', '原创段落：During the school repair day, a retired mechanic showed the students how to mend a bicycle chain. In return, the students helped him scan several old photographs. At the next table, a local resident taught a boy to sew on a button, and he showed her how to enlarge the text on her phone.\n词语提示：mechanic 机械修理工；in return 作为回报；enlarge 放大。\n示范任务：概括这段为什么并列写两组活动。', [
                ('先列出两组具体事件', '第一组：长者教修车链，学生帮扫描照片；第二组：居民教缝纽扣，男孩帮调整手机文字大小。'),
                ('寻找共同方向而不是共同名词', '每组都有“成年人教学生”和“学生反过来提供帮助”，共同点是不同年龄的人交换技能，而不只是有人修东西。'),
                ('检查是否概括过头', '可以说活动中的参与者互教技能；不能说年轻人技术一定更好，也不能说所有居民因此形成终身友谊，这些比较和后果都没写。'),
            ], '主旨：People of different ages shared useful skills with one another at the event.\n活动中不同年龄的参与者相互分享实用技能。', '没有现成主题句时，用“几件事共同证明了什么”归纳；不要为了寻找首句答案，把后面的反向帮助丢掉。'),
        ],
        [
            contrast('“图书馆用了彩色标签”：只覆盖一个细节', '“几项调整帮助学生选书”：覆盖全段主要信息', '把候选主旨逐句对照，检查是否漏掉并列的重要信息。'),
            contrast('“不同年龄的人交换技能”：贴近两组证据', '“年轻人比成年人更有能力”：强加比较', '概括允许压缩，不能把互补关系改成高低评判。'),
        ],
        ['不要把背景句、举例句和主题句一律按位置判定。', '不要因选项重复原文某个醒目词就认为它覆盖全段。', '段落主旨只需覆盖这一段，不必强行概括尚未读到的全文。'],
        ['逐句辨功能 → 找共同中心 → 写出对象与主要陈述。', '用“覆盖主要信息、不扩大范围、不增补结论”检验概括。'],
    ),

    'READ-0012': guide(
        '推理就是沿着文章给出的台阶再走一小步。每走一步都要说得出依据；“可能如此”不等于“文中支持如此”，有依据的推断也不一定能升级成“必然如此”。',
        [
            concept('区分原文事实、有限推断和猜想', '事实是文中直接给出的信息；推断是把相关信息联系起来后有依据的理解；猜想则加入了文章没提供的动机、因果或未来结果。可用“原文说 A 和 B，所以在这些限制下可以判断 C”检查中间是否缺了证据。'),
            concept('数据：先核对分母、对象、时期和单位', '人数增加不等于比例增加；局部温度与全地区平均温度也不能直接相减。两个时点通常只能支持这段时期的变化，不能证明以后持续增长。先读清 what、when、how many/out of how many，再比较。'),
            concept('行为：可提示当下态度，不能读心', '一个人主动投入时间、认真核查或持续提供帮助，可以支持谨慎的态度判断。但外部行为常有多种原因；要结合人物语言和背景，不轻易断言永久性格、内心唯一动机或从未有过其他态度。'),
            concept('对比：比较同一维度，不额外指定原因', '一种方案更快但更贵，只能按相应维度说“更快”或“更贵”；不能直接说它对所有人更好。观察到两个变化同时发生，也不等于其中一个造成另一个，需要更明确的因果证据。'),
            concept('语气强度要与证据匹配', 'may、suggest、likely 与 must、prove、always 强度不同。数据、行为和对比是本课三类常见线索，不是推理类型的完整清单；每一次都要检查范围和强度，不能靠某个标签自动认可答案。'),
        ],
        [
            example('人数更多，比例却可以更低', '原创资料：In a survey of first-year students, 20 out of 100 respondents in 2024 said they cycled to school. In the same type of survey in 2025, 36 out of 240 respondents said so. The report did not give information about students who did not respond.\n词语提示：respondents 回答调查的人；cycled 骑自行车。\n示范任务：哪些比较有依据，哪些没有？', [
                ('先固定比较对象', '比较的是两次调查的受访学生，不是全校所有学生。2024 年样本 100 人，2025 年样本 240 人，分母不同。'),
                ('分别算人数与比例', '报告骑车的人数由 20 增至 36，增加 16 人；比例由 20/100 = 20% 变为 36/240 = 15%，下降 5 个百分点。人数与比例可以方向相反。'),
                ('给结论划边界', '数据支持“两次受访者中骑车人数增加，而所占比例下降”。没有未回复学生的信息，不能直接说全校骑车人数、全校骑车比例或学生健康发生了同样变化。'),
            ], '支持的结论：Among the respondents, more students reported cycling in 2025, but they formed a smaller share of the sample.\n受访者中的骑车人数更多，但占受访样本的比例更低。', '比较任何增长时先问“增长的是绝对数量还是比例”。20% 到 15% 是下降 5 个百分点，不是下降 5%；相对原比例的降幅是 25%。'),
            example('行为可以支持关心，但不能证明所有动机', '原创段落：After reading the draft timetable, Ms Chen noticed that the final bus left before the club meeting ended. She asked the organiser to move the meeting earlier and offered to check the bus times again. She explained that students who lived far away should also be able to take part.\n词语提示：draft timetable 暂定时间表；organiser 组织者。\n示范任务：从她的行为和解释可以推断什么？', [
                ('圈出行动证据', '她注意到散会晚于末班车，要求提前，并愿意再次核对车次。不是只有“皱眉”一类含义模糊的单个动作。'),
                ('用人物自己的解释限定方向', '她明确说明住得远的学生也应能参加。行动与这句话共同支持“她在意活动是否方便这些学生参与”。'),
                ('排除多余结论', '不能由此说她讨厌原组织者，也不能断言时间一定会调整、所有学生都会参加或她自己住得很远；这些都需要新证据。'),
            ], '有依据的推断：Ms Chen is concerned about making the meeting accessible to students who rely on the bus.\n她关心依赖公交的学生能否方便地参加活动。', '由行为推态度时，优先寻找行为与明确语言相互支持的证据。再检查答案有没有把“关心参与条件”夸大成“保证每人参加”。'),
        ],
        [
            contrast('“活动开放后留校人数增加”：时间上先后出现', '“活动导致人数增加”：因果判断', '只有先后或同时变化，通常不足以排除其他原因。'),
            contrast('“在这次样本中比例较低”：保留范围', '“全校学生越来越不喜欢骑车”：扩大范围并加入心理解释', '对比数据只支持与测量对象、时期和指标匹配的结论。'),
        ],
        ['原文没有明确使用目的或原因时，不把相关变化直接当作因果证明。', '不要混淆百分数、百分点、总量及每人平均量。', '合理不等于有文中依据；选项再符合常识，也必须接得上证据。'],
        ['找证据 → 说明中间关系 → 检查对象、时期、范围和语气。', '数据先查口径，行为配合语境，对比不偷添因果。'],
    ),

    'WRITE-0008': guide(
        '邀请信的核心是帮助对方决定能不能、愿不愿意来。写完后，读者应知道：邀请我做什么，什么时候到哪里，我要承担什么，怎样回复。',
        [
            concept('先拆读者、身份和邀请目的', '邀请同学参加活动、邀请老师作分享、邀请来宾担任评委，主体信息不同。先确定是谁写给谁、希望对方参加还是承担具体任务，再决定称呼和语气，不把所有题目套成一个文化节模板。'),
            concept('时间地点要让对方可以行动', '具体到题目要求的日期/星期、起止时间和场所；活动内容与来宾职责分开说。英文常用 at 3 p.m.、on Friday、in Room 204。题目已有安排必须保留，未提供的信息只在允许自拟的练习情境里补充。'),
            concept('说明邀请理由和活动价值', '理由应与对方或活动有关，例如对方喜欢摄影、可以介绍观鸟经验。不要只写 very meaningful，也不要夸成“您不来活动就会失败”。一两句具体内容通常比重复热情更有用。'),
            concept('用礼貌邀请，不替对方作决定', 'Would you like to join us? 适合同辈；We would be delighted if you could ... 可用于较礼貌的邀请。结束时给出回复方式和期限，不把邀请写成命令，也不声称对方已答应。'),
            concept('先准确，再增加句式变化', '基础薄弱时可用清楚的短句交代目的、安排、期待。若用定语从句修饰活动，检查 which 指向是否明确；若用不定式说明目的，确认逻辑自然。词数、称呼、署名与格式以具体试题要求为准。'),
        ],
        [
            example('给交换生的参加邀请：先把安排说清楚', '原创完整情境：你是 Li Hua，邀请交换生 Mia 参加校园摄影散步。活动定于下周三 4:00—5:00 p.m.，在学校正门集合，由美术老师带队拍摄校园里容易忽略的细节。可用手机，不需要摄影经验。请她最迟周二邮件回复。以下直接示范写作过程。', [
                ('列不能漏的事实', '收件人 Mia；活动 campus photo walk；下周三 4 点到 5 点；正门集合；老师带队；拍校园细节；手机即可；最迟周二回复。'),
                ('把事实按阅读顺序排好', '先发出邀请，接着说明集合与活动内容，再降低参与门槛，最后请回复。时间地点放在主体前半，避免藏在礼貌套话中。'),
                ('选择可控制的句型', '用 I would like to invite you ... 表目的；We will meet ... 交代集合；Our art teacher will ... 交代内容；Please reply by ... 给回复动作。'),
                ('复查指代与时间', 'next Wednesday 是活动日，Tuesday 是回复期限，两者不互换。our school 与 the main gate 指向明确，不新增费用、器材要求或已获同意等信息。'),
            ], 'Dear Mia,\nI would like to invite you to our campus photo walk next Wednesday.\nWe will meet at the main gate of our school at 4 p.m., and the walk will finish at 5 p.m. Our art teacher will guide us around the campus to photograph details we often miss. You can use your phone, and no photography experience is needed. It will be a good chance to see familiar places in a new way.\nPlease reply by Tuesday if you can join us. I hope to see you there.\nBest wishes,\nLi Hua', '这封信是给已有完整设定的原创示范。换到别题时保留“目的—安排—回复”的功能，重新填写题目事实，不照搬人名、日期或活动。'),
            example('邀请老师分享：具体说明希望他做什么', '原创完整情境：你代表学校自然社邀请 Mr Green 作分享。活动在下周五 3:30—4:30 p.m. 于 Room 204 举行，希望他讲 20 分钟本地鸟类知识，并指导学生识别校园常见鸟。社团备有照片。请他最迟周一回复能否参加。', [
                ('把活动总时长与来宾任务分开', '社团活动共一小时，但邀请分享只有二十分钟。不能把 Mr Green 的演讲写成持续整场一小时。'),
                ('选择合适的称呼与语气', '用 Dear Mr Green；正文明确 I am writing on behalf of ...。用 Could you ...? 提出任务，礼貌并给对方选择余地。'),
                ('加入真正有用的准备信息', '已准备照片，能用于示范识别；这比连续写 wonderful、amazing 更能帮助来宾判断如何参与。'),
                ('核查四个数字与截止日', '3:30 开始、4:30 结束、Room 204、20-minute talk 都要准确；Monday 是回复日，Friday 是活动日。'),
            ], 'Dear Mr Green,\nI am writing on behalf of our school nature club to invite you to our meeting next Friday.\nThe meeting will take place in Room 204 from 3:30 to 4:30 p.m. Could you give a 20-minute talk about local birds and help us identify some common birds on campus? We have prepared photographs for the activity. Your knowledge would help us observe the birds around us more carefully.\nPlease let us know by Monday whether you are available. We would be pleased to welcome you.\nYours sincerely,\nLi Hua', '来宾承担演讲、评委或示范任务时，要写清具体期待和所需时间；“欢迎出席”不能代替对角色的说明。'),
        ],
        [
            contrast('The activity will be wonderful.：只有评价', 'We will photograph details around the campus.：具体活动', '邀请理由和活动内容应帮助读者作决定，而不只是表示热情。'),
            contrast('You must come and give a speech.：带命令意味', 'Could you give a 20-minute talk?：礼貌说明任务', '邀请要尊重对方能否参加，具体且留有回复空间。'),
        ],
        ['不要漏掉活动时间地点，或混淆活动日期与回复期限。', '不要邀请“参加”后在正文突然增加未说明的主持、演讲或付费责任。', '不为凑复杂句牺牲主谓完整，也不把某篇范文词数当作所有试题统一要求。'],
        ['先列读者所需的事实，再按邀请、安排、回复组织。', '礼貌来自清楚和尊重，不靠堆砌夸张赞美。'],
    ),

    'WRITE-0029': guide(
        '续写不是另开一个更热闹的故事。原文留下的问题和两段首句，就是你要接牢的三处接口。“五步”可以帮助组织因果，但不要求每个故事都先失败、再成功。',
        [
            concept('第一步：收拢原文的事实与未解决问题', '列清人物、时间、地点、关键物品和冲突。区分原文已经发生的事与只是担心发生的事。续写可合理补充细节，但不能随意换人物性格、引进没有铺垫的救星，或忘掉核心问题。'),
            concept('第二步：用两段首句反推必须衔接的动作', '第一段首句限制开头场景；第二段首句规定下一段起点。若第二段开始时主人公正在向同伴递信，第一段至少应让他找到信、拿到信并有递出的理由。过渡不是只加 Then，而是补足因果条件。'),
            concept('第三步：每段安排能推动事情的行动', '让人物观察、选择、尝试、求助或解释，行动改变局面。第一段可以解决部分问题，也可以获得新线索；第二段再完成必要行动和情绪变化。没有必要为制造曲折强行添加受伤、暴雨或争吵。'),
            concept('第四步：让情绪跟随可见证据变化', '紧张、后悔、放心要有触发点。可以用握紧纸角、重新抬头、放慢脚步等具体动作承载情绪；不要一上来先堆形容词，后面却没有任何事件让情绪改变。'),
            concept('第五步：收束原冲突并回看首句约束', '结尾回应原文的人物关系或问题，可以留下克制的认识，不必固定写宏大道理。通读两段，检查物品从何而来、人物如何到场、时间是否够用，以及是否原样保留题目给出的首句。示范篇幅不代替试题词数要求。'),
        ],
        [
            example('第一段解决部分问题，第二段完成合作', '原创背景：Nina and Bo were preparing a paper bridge for a school display. While moving it, Nina loosened one side. She worried that Bo would blame her and said nothing. Ten minutes before the display, Bo noticed the bridge leaning. A roll of tape lay beside their tools.\n给定第一段首句：Nina took a breath and told Bo what had happened.\n给定第二段首句：When the first visitors arrived, the bridge was standing again.\n示范任务：用原有工具、诚实与合作，把两段接起来。', [
                ('锁定事实与冲突', '桥一侧松开；Nina 隐瞒并担心责怪；时间只剩十分钟；现场有胶带与工具。续写需要同时回应桥和两人的合作关系。'),
                ('从第二段首句往前倒推', '游客到时桥已站好，所以第一段必须写出发现具体松动处、修复和简单检查，不能把第一段全花在哭泣后让桥突然完好。'),
                ('安排有资源支持的动作', 'Nina 承认并指明松动处；Bo 稳住桥；两人用已有胶带修复。行动直接利用原文材料，无需新来一位工程师。'),
                ('设计第二段的推进与情绪', '游客到来后展示继续；Bo 邀请 Nina 一起说明，不让她独自躲开。握胶带的手放松，体现她从害怕转向愿意面对。'),
                ('检查是否强加失败模板', '第一段成功修好桥，第二段仍可推进信任和展示。故事不需要再塌一次才算有情节。'),
            ], 'Nina took a breath and told Bo what had happened. She pointed to the loose corner, keeping her eyes on the table. Bo was quiet for a moment. Then he held the bridge steady and asked her to pass the tape. Together, they fixed the corner and added a second strip underneath. They gently pressed the top to check it. This time, it stayed level.\n\nWhen the first visitors arrived, the bridge was standing again. Nina stepped back, but Bo moved aside to make room for her. “We can explain it together,” he said. She described how they had strengthened the corner while Bo showed the visitors their design. Her hands slowly relaxed. As they packed up later, she thanked him and said she would speak up sooner next time.', '衔接检查可用两个问题：第二段首句描述的状态，是第一段哪几个动作造成的？最后的关系变化，是否由人物真实做出的选择支撑？'),
            example('没有比赛，也能把普通小事写完整', '原创背景：Owen agreed to help his neighbour Mrs Lee bring boxes of old family photographs to the community room. On the way, he picked up a small envelope that had slipped from one box and put it in his pocket. When they arrived, Mrs Lee searched for a photograph of her brother and grew worried. Owen suddenly remembered the envelope.\n给定第一段首句：Owen reached into his pocket.\n给定第二段首句：Mrs Lee held the photograph close and began to smile.\n示范任务：接续找回照片的过程，不新增无铺垫的秘密身份。', [
                ('分清原文已知与未知', '已知信封掉出、Owen 捡起并放入口袋；未知其中是否就是所找照片。不能在第一句就跳成“照片已归还”，要补打开和辨认。'),
                ('根据第二段首句搭桥', 'Mrs Lee 第二段已拿着照片，所以第一段需出现取出信封、说明来历、交给她、她认出照片。物品流转必须交代清楚。'),
                ('选择合理的微小阻力', 'Owen 担心自己忘记及时说明，使她多担心了一会儿；用道歉和递出信封化解即可，不强行写偷窃误会或失散亲人突然出现。'),
                ('让第二段多推进一层', 'Mrs Lee 说明照片的珍贵之处，Owen 倾听并帮忙妥善整理。微笑有找回照片这个原因，后续行动呼应最初的搬运任务。'),
                ('回看结尾和人物边界', '用更仔细地整理照片收尾，体现 Owen 的变化。故事中的简单家族回忆是与旧照一致的原创补充，不把它升级为原文未铺垫的大事件。'),
            ], 'Owen reached into his pocket. The envelope was still there, slightly bent at one edge. “I found this on the path,” he said. “I should have told you sooner.” He handed it to Mrs Lee and waited as she carefully opened it. A small black-and-white photograph slid out. She looked at it for a long moment, then nodded. “This is the one.” Owen let out the breath he had been holding.\n\nMrs Lee held the photograph close and began to smile. She told Owen how her brother had taught her to ride the bicycle in the picture. Owen listened instead of rushing to the next box. Then he found a clear cover for the photograph and helped her place it with the others. Before carrying the empty boxes away, he checked the path once more.', '普通物品也能推动完整故事。让“找到—认出—珍惜—更仔细地行动”形成因果链，比突然加中大奖或陌生人救场更容易与原文协调。'),
        ],
        [
            contrast('第二段突然出现已经修好的桥：缺少过程', '第一段利用已出现的胶带修好桥：因果连续', '后段状态必须在前文找到可信的形成过程。'),
            contrast('每个故事都安排首段失败、次段成功：固定模板', '按给定首句分配修复、解释、合作或情绪变化：贴合原文', '五步用于组织思路，不规定每一段必须经历哪一种成败。'),
        ],
        ['不要改掉题目给定的段首句，也不要让续写第一句重复上一句却不推进。', '不要凭空加入解决全部困难的人或物；先用原文已有资源。', '不要让情绪突然翻转或让结尾说教压过已经完成的故事。'],
        ['读约束 → 倒推衔接 → 安排行动 → 让情绪有因 → 回应冲突。', '两段各自有推进作用，且人物、物品、时间与因果能够接上。'],
    ),

    'CLOZE-0004': guide(
        '看到 but，先别急着把“开心”换成“难过”。转折常常是在说：“按前面的情况，本来容易预期 A，实际却是 B。”找清预期被哪里改变，才知道空格该表达什么。',
        [
            concept('转折可以改变预期，不一定改变情绪正负', 'Although the task was difficult, she kept trying. 改变的是“困难可能使人停下”的预期，后半可以仍写坚持的行动。若两个方案一个轻便、一个耐用，也可能是不同维度的对比，不能用正负词机械相撞。'),
            concept('逻辑关系要把前后两个命题读完整', '先问前面断言什么，后面补充、限制或否定了什么。but/however/yet 常提示转折；though/although 引出让步背景；instead 强调采用另一个行动。连接词是路标，具体词义仍由人物动作、对象和上下文决定。'),
            concept('答案不仅符合逻辑，还要符合搭配和后文', '空格可能是动作、情绪、方式或连接语。先预测它需要表达的大致意思，再看选项能否与宾语、介词或后续行为搭配；不能因为一个选项“看起来积极”就忽略后面明确的动作证据。'),
            concept('没有明显转折词，也要留意变化', '人物起初准备离开，后来放下包重新坐下，动作本身就显示改变。反过来，即使有 however，也不代表此前所有信息失效；作者可能只给优点加一项限制。'),
        ],
        [
            example('疲惫不等于接下来一定抱怨', '原创演示片段：After three hours at the help desk, Lili was tired. Yet when an elderly visitor asked her to repeat the directions, she explained them ____ and walked with him to the correct door.\n演示候选：patiently / carelessly / angrily / secretly。词语提示：directions 路线说明。这里直接展示判断过程，不要求先作答。', [
                ('说清前文引出的预期', '连续服务三小时、感到疲惫，可能让人缺乏耐心。Yet 提示她实际表现没有顺着这个预期走。'),
                ('用后续动作确定方向', '她不但重复解释，还陪访客走到正确的门口，说明认真帮助。这个明确动作比“前负后正”的粗略判断更有力。'),
                ('检验搭配并排除其他意思', 'explain patiently 表示耐心解释，与陪同引路一致；carelessly、angrily 与帮助行为及转折不符；secretly 表示秘密地，文中没有保密情境。'),
            ], 'patiently。她虽然疲惫，仍耐心解释并陪访客走到正确入口；转折针对的是疲惫可能带来的不耐烦。', '解释答案时要同时指向逻辑关系和动作证据。若没有 walked with him 等支持，仅凭 tired + yet 未必能排除所有其他副词。'),
            example('优点仍成立，只是新增了限制', '原创演示片段：The folding display board was light and easy to carry. However, it was not ____ enough to hold the heavy metal signs. The students kept the board for paper notices and used a wooden stand for the signs instead.\n演示候选：strong / bright / popular / familiar。词语提示：folding 可折叠的；stand 支架。', [
                ('保留前半已确认的优点', '轻、容易携带仍是真的。However 没有把这些优点改成缺点，而是引入另一项限制。'),
                ('找空格所在句的具体维度', 'hold the heavy metal signs 是承托沉重的金属标牌，讨论承重能力；not ... enough 表示能力未达到所需程度。'),
                ('用处理方式反证', '后来把板留给轻纸通知，把重标牌放到木支架上，正好回应承重不足。strong 符合这一关系；亮度、人气、熟悉程度都解释不了换支架。'),
            ], 'strong。板轻便，但不够结实，无法承托重标牌；学生按重量改用了不同载体。', 'but/however 后可能是使用条件上的限制。答题时说出具体比较维度，如重量、价格、速度、适用对象，而不只写“转折所以选反义词”。'),
        ],
        [
            contrast('He was nervous, but he spoke clearly.：表现超出预期', 'He was nervous, so his voice shook.：后项被写成结果', '先理解两项陈述的关系，再区分转折和因果。'),
            contrast('The board is light, but not strong enough.：一项优点加一项限制', 'The board is heavy and difficult to carry.：另一个事实组合', '转折不会自动把前半所有形容词改成反义词。'),
        ],
        ['不要用“积极选消极、消极选积极”代替句意分析。', '不要只看空格前的连接词；决定词义的证据可能在空格后面。', '注意 although/though 与主句的关系，标准书面表达中通常不再用 but 重复连接同一对分句。'],
        ['读出原预期 → 找实际变化/限制 → 用搭配与后文核对。', '写出转折发生在哪个具体维度，而不只写“有 but”。'],
    ),
}


EXTRA_SOURCES = [
    {
        'title': 'British Council · Present simple',
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/present-simple',
        'scope': 'GRAM-0005：一般现在时的惯常情况、事实及 do/does 结构；全部场景与例句另行原创。',
    },
    {
        'title': 'British Council · Past simple',
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/past-simple',
        'scope': 'GRAM-0005：过去事件与过去习惯、did 后的动词形式；全部场景与例句另行原创。',
    },
    {
        'title': 'British Council · Present continuous',
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/present-continuous',
        'scope': 'GRAM-0006：正在进行、临时阶段、将来安排与状态动词边界；全部场景与例句另行原创。',
    },
    {
        'title': 'British Council · Past continuous',
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/past-continuous',
        'scope': 'GRAM-0006：过去参照时点上的过程及背景事件；全部场景与例句另行原创。',
    },
    {
        'title': 'British Council · Past perfect',
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/past-perfect',
        'scope': 'GRAM-0008：had + 过去分词、过去参照点、此前经历及持续状态；全部场景与例句另行原创。',
    },
    {
        'title': 'British Council · Passives',
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/passives',
        'scope': 'GRAM-0011：被动的信息焦点、be + 过去分词及进行/完成被动结构；全部场景与例句另行原创。',
    },
    {
        'title': 'Cambridge English Grammar Today · Verb patterns: with and without objects',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/transitive-verbs',
        'scope': 'GRAM-0011：arrive、happen 等不及物用法，以及先检查动词是否带宾语的判断基础；例句另行原创。',
    },
    {
        'title': 'Purdue OWL · Subject/Verb Agreement',
        'url': 'https://owl.purdue.edu/owl/general_writing/grammar/subject_verb_agreement.html',
        'scope': 'GRAM-0013：主语与中间修饰语、each 等单数表达、并列结构；集合名词仍须注意英美及语境差异。例句另行原创。',
    },
    {
        'title': "Oxford Advanced Learner's Dictionary · Number",
        'url': 'https://www.oxfordlearnersdictionaries.com/definition/english/number_1',
        'scope': 'GRAM-0013：a number of 表若干人/物时的复数谓语，与 the number of 表数量时的用法对照；例句另行原创。',
    },
    {
        'title': 'Cambridge English Grammar Today · That-clauses',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/that-clauses',
        'scope': 'GRAM-0203：that 引导内容从句的作用；从句对照及全部例句另行原创。',
    },
    {
        'title': 'Cambridge English Grammar Today · What',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/what',
        'scope': 'GRAM-0203：what 的疑问意义、所……的事物意义，以及不能直接替代有先行词定语从句关系词的边界；例句另行原创。',
    },
    {
        'title': "British Council · Verbs in time clauses and 'if' clauses",
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/verbs-time-clauses-if-clauses',
        'scope': 'GRAM-0205：将来时间/条件状语从句的现在形式，以及 will 的特殊意义边界；对话与例句另行原创。',
    },
]
