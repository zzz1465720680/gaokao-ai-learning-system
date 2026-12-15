"""Original explain-first lessons for the thirteen remaining grammar cards.

Stable IDs and lesson titles are retained from kbdata/grammar.py and
kbdata/supplement.py. All worked situations are original teaching demonstrations,
not unseen assessment items. Rules were checked against the primary references
listed below; independent teacher review has not been completed.
"""

from .teaching_guides import concept, example, contrast, guide


GRAMMAR_COMPLETE_GUIDES = {
    # 并列句与并列连词
    'GRAM-0003': guide(
        '两句话都有道理，还要说清它们怎样相连：是在补充、转折、选择，还是交代结果？连词像道路上的方向标，换一个词，读者对两件事的关系就会变。',
        [
            concept('先认连接的层级', 'and、but、or 可以连接词、短语或分句。The room is small but comfortable. 连接两个表语；The room is small, but it has enough light. 连接两个分句。不要因为有 and 就断定有两个完整句子，也不要要求共享主语的并列谓语重复写主语。'),
            concept('先说逻辑，再选连词', 'and 常补充或顺接，but/yet 表对照或转折，or 表选择，也可在劝告后引出不遵从的后果；so 引出结果。A 所以 B 与 A 尽管如此仍 B 是不同关系。前后都是完整分句只说明需要处理连接，不能自动决定选哪个词。'),
            concept('祈使句后的 and 与 or 指向不同条件', 'Save a copy, and you will have a backup. 说照做后的结果；Save a copy, or you may lose your work. 说不照做可能出现的后果。要把隐含的 if you do / if you do not 补出来，不能背成“祈使句后只能填 or”。'),
            concept('配对结构与标点分别检查', 'both A and B、either A or B、not only A but also B 要让 A、B 承担对应职能，如两个目的地或两个行动。however、therefore 等连接副词不能单靠一个逗号把两个独立分句粘起来；可分句号，或用分号。not only 是否触发倒装还要看它修饰的是主语还是前置状语。'),
        ],
        [
            example('同一台设备，优点、限制、结果逐层连接', '原创情境：The small projector was easy to carry. Its battery lasted only forty minutes. We packed a spare battery.\n把前两句的优点与限制用 but 连接，再用 so 交代准备备用电池的结果；说明为何不把两处都写成 and。', [
                ('识别三个完整分句', '第一句主干 projector was easy，第二句 battery lasted，第三句 we packed。它们各有主语和谓语，不是 easy 与 carry 等单词之间的并列。'),
                ('确定第一层对照', '便于携带是优点，电池只能用四十分钟是限制。but 明说这种对照；and 虽能连接两项事实，却没有直接突出这个转折。'),
                ('确定第二层因果方向', '准备备用电池是对续航短的应对，所以 so 放在 packed 前，引出结果。不能倒读成“因为带了备用电池，所以续航短”。'),
                ('核对句界和信息完整性', '可把三个分句连成一句；也可在第二句后停顿，用 That is why ... 承接。这里保留 but 和 so，读者能顺着优点、限制、应对读下去。'),
            ], 'The small projector was easy to carry, but its battery lasted only forty minutes, so we packed a spare battery.\n投影仪便携，但续航只有四十分钟，因此我们带了备用电池。and 并非一出现就语法错误，只是没有表达本题要求的两层关系。', '如果题目只要求连接而未给逻辑，先说明不同连词会产生的意思；不能把“本语境更合适”说成“其余形式在所有语境都错”。'),
            example('照做有什么好处，不照做有什么后果？', '原创说明：Store the photos either on a memory card or on the school server. Keep a second copy on another device, ___ you can recover the photos if one device fails. Keep a second copy on another device, ___ a device failure may destroy your only copy.\n解释 either...or 的范围，并补入 and/or。', [
                ('圈出两个可选地点', 'either 后是 on a memory card，or 后是 on the school server。两项都是存储地点，连接范围不是整条说明与下一句。'),
                ('把第一处条件说完整', '第一空后说有一台设备坏了仍能恢复照片，这是“如果在另一台设备上保留第二份”带来的好处，用 and 对接照做后的结果。'),
                ('把第二处隐含否定找出', '第二空后是唯一副本可能毁掉，隐含条件是“如果不保留第二份”，用 or 表否则。两个空前的祈使句相同，答案由后果方向决定。'),
                ('检查并列与从属同时存在', '第一处 if one device fails 是条件从句，附在 can recover 所在分句里；and 连接外层两部分，不应把 if 与 and 当成重复连词。'),
            ], 'Store the photos either on a memory card or on the school server.\nKeep a second copy on another device, and you can recover the photos if one device fails.\nKeep a second copy on another device, or a device failure may destroy your only copy.\n两空依次为 and、or。', '遇到多个连接词要先分层：一个词连接外层，另一个词引导内层从句，可以各司其职。判断重复必须看它们是否抢同一项连接工作。'),
        ],
        [
            contrast('The screen was small, but the text was clear.：用 but 连接两个分句', 'The screen was small; however, the text was clear.：分号加连接副词', '逻辑近似不表示语法位置和标点完全一样。'),
            contrast('Follow the path, and you will reach the lake.：照做的结果', 'Follow the path, or you may get lost.：不照做的后果', '先补出隐含条件，再选 and 或 or。'),
        ],
        ['不要把“有两个动词”直接等同于缺并列连词；先区分分句、并列谓语和非谓语。', '不要把 however 当作 but 原位替换而留下两个独立分句间的逗号拼接。', '只有连接同一层的两部分时才谈配对；不同层级可以各有连接词。'],
        ['确定连接的是词、短语还是分句。', '把补充、转折、选择、结果用中文说清。', '最后检查并列范围、句界标点和有无不必要的重复。'],
    ),

    # 一般将来时与将来进行时
    'GRAM-0009': guide(
        '“明天见面”“明天十点正在见面”“我现在决定明天去见面”都指未来，却给出不同信息。先问说话者是在宣布决定、介绍安排，还是把镜头放到未来某一刻。',
        [
            concept('will 与 be going to 表达的视角', 'will + 原形可用于预测、承诺、意愿或当场决定；be going to + 原形常说已有意图或根据当前迹象作预测。它们不是按“近未来/远未来”硬分，某些语境两者都自然。遇到语境不足的空，不能凭一个 tomorrow 制造唯一答案。'),
            concept('现在形式也能讲未来', 'The ferry leaves at six tomorrow. 以一般现在时说时刻表；We are meeting the guide at six tomorrow. 以现在进行时说已安排的见面。这里 meeting 不是“此刻正在见面”。个人安排还可用其他将来表达，重点是具体语境而非人物与事物的机械分类。'),
            concept('将来进行时把镜头放进过程', 'will be doing 说未来某一时间正在展开的活动，也常描述预计按安排发生的活动。will、be、doing 三部分缺一不可。I will repair the shelf. 交代将来的修理；At noon, I will be repairing it. 突出中午处于修理过程，不保证恰在中午开始或结束。'),
            concept('“主将从现”先限定从句功能', 'I will call when the session ends. 中 when 从句说打电话的时间，通常用 ends 表将来；I do not know when the session will end. 中 when 从句是“不知道的内容”，可用 will end。不能见 when/if 就禁用 will；意愿等特殊情态用法还须另看含义。'),
        ],
        [
            example('时刻表、约定和刚作出的决定', '原创场景：明天渡船按时刻表六点开；你已与向导约好五点半在码头见。现在同伴发现没有打印路线，你当场说“我来打印”。用三句英语分别表达，并解释选择。', [
                ('把固定班次与说话时刻分开', '渡船的 leaves 用一般现在时陈述时刻表，tomorrow 明确所说班次在未来。不能因有 tomorrow 就强制替换为 will leave。'),
                ('把已经确认的见面作为安排', '与向导的时间、地点已经约定，We are meeting the guide ... 自然呈现这项未来安排；这里不以正在见面为前提。'),
                ('给即时回应使用 will', '看到缺少路线打印件才决定帮忙，可说 I will print the route.；will 在此兼有即时决定与主动承担的语气。'),
                ('区分合适表达与唯一语法形式', '用 We are going to meet ... 也可能成立，强调已有计划；三句示范的是各自突出的视角，不声称同一未来事实只有一种时态说法。'),
            ], 'The ferry leaves at six tomorrow. We are meeting the guide at the pier at half past five. I will print the route for us.\n第一句介绍班次，第二句介绍已约定的安排，第三句是此刻主动承担打印任务。', '在通知或对话里先找证据：是公开日程、双方约定、已有意图，还是此刻回应？未来时间相同，表达重点可以不同。'),
            example('未来十点处在过程里，何时结束又是另一问', '原创情境：A workshop will run from nine to eleven tomorrow. 此时你想说：“十点我会正在制作一个模型。结束时我会发消息；不过我还不知道后面的讨论何时结束。”', [
                ('定位未来参照点', 'tomorrow at ten 落在九点到十一点的工作坊期间。题目要求呈现制作过程，用 I will be making a model，不能省去 be。'),
                ('区分过程与完成承诺', 'will be making 只给十点的进行画面；它没有承诺模型十点完成。要说完成截止时间，应另用明确的完成表达。'),
                ('处理作为时间条件的 when', '“工作坊结束时发消息”可写 I will message you when the workshop ends.。ends 所在从句限定发消息的时间，不是转述一个问题。'),
                ('处理作为未知内容的 when', '“不知道讨论何时结束”可写 I do not know when the discussion will end.。will end 在内容从句里谈未来结束时间，不违反前句时间状语从句的习惯。'),
            ], 'At ten tomorrow, I will be making a model. I will message you when the workshop ends, but I do not know when the discussion will end.\n十点的制作是过程；发消息以结束为时间条件；末尾的 when 引导未知的结束时间。', '先给 when 从句贴上“发生时间”或“询问内容”的功能标签，再决定形式；同一个长句的两个 when 不必采用同一种时态。'),
        ],
        [contrast('We are visiting the studio tomorrow.：介绍未来安排', 'At three tomorrow, we will be visiting the studio.：展示未来某时的活动', '现在进行时与将来进行时均可指未来，但观察位置不同。'), contrast('I will check the tickets when the bus arrives.：公交到达时检查车票', 'I will check when the bus will arrive.：查明公交将何时到达', '第二句检查的是到达时间这个信息，不能只按连接词形状判断。')],
        ['不要写 will working 或 will be work；进行结构需要 will be working。', '将来进行时可以使某些询问较中性，但不是凡用了它就一定礼貌。', '不要把个人计划一律归为 going to，或把所有一般现在时解释成现在发生。'],
        ['先辨决定、预测、安排和未来过程。', '再确认未来时间锚点与活动的关系。', '检查从句功能，最后补齐 will、be 和动词形式。'],
    ),

    # 时态混合判断流程
    'GRAM-0010': guide(
        '一段话可以从“上周发生什么”切到“当时之前发生什么”，再回到“现在仍有什么影响”。混合时态不是把全文统一成一种时态，而是让每个分句站在自己的时间位置上。',
        [
            concept('先把时间词分配给所属事件', 'Yesterday I met the engineer who has maintained this lift for years. 中 yesterday 修饰 met，不要求 has maintained 一起变成过去时。先划分主句、关系从句、转述内容，再把时间证据放进对应的分句。'),
            concept('每个事件需要一个观察点和一种视角', '一般过去时记录过去事件，过去进行时展开过去某时的过程，过去完成时从过去锚点回看更早情况；现在完成时从现在回看。先后已由 after/before 等清楚表达时，较早动作不一定强制用过去完成时。'),
            concept('同时不等于必须同一种时态', 'While Lin was testing the sensor, I knew the spare one was ready. 中测试是过程，knew 表当时的认知状态，不应为了“同时”改成 was knowing。两个进行体也可以同时发生，但是否用进行体还受动词意义和叙述重点影响。'),
            concept('完整谓语包括语态与一致', '确定时间关系后，还要问主语是实施者还是受事者，再核对单复数。had repaired 与 had been repaired 都回看过去更早的事，区别在谁修谁。时间词无法代替这些结构检查。'),
        ],
        [
            example('一个到达时点，三种时间层次', '原创记录：Yesterday at four, we arrived at the archive. A technician was examining the scanner. It had stopped working at three, but the visitors did not know why it was unavailable.\n解释 arrived、was examining、had stopped、did not know 为什么不同。', [
                ('建立叙述锚点', 'yesterday at four 与 arrived 确定过去四点的到达事件，arrived 用一般过去时推动记录。不能把三点也当成到达时间。'),
                ('把镜头放到当时的过程', 'was examining 展示到达时技术员正在检查扫描仪；它没有说明检查恰好在四点开始。technician 为单数，助动词用 was。'),
                ('从四点回看三点', 'had stopped 把停止工作放在到达前的一小时，为当时检查提供背景。过去完成的参照点是过去四点，不是直接以现在为参照。'),
                ('让状态保留适合的形式', 'did not know 描述游客当时不知道原因，was unavailable 描述设备当时不能使用。它们与检查在时间上重叠，也不必都改成进行时。'),
            ], '时间层次为：三点停机（had stopped）→ 四点到达（arrived）；在四点附近技术员正在检查（was examining），游客仍不知道原因（did not know）。不同形式共同构成一段连贯记录。', '给每个谓语各写一句依据：何时、相对哪个锚点、看事件还是过程/状态。若只能写“全文过去”，说明还没分出层次。'),
            example('过去一次创建，与一直延续到现在的工作', '原创情况：我们在2023年建立了社区种子库；从那时到现在一直保存当地品种。昨天添加了两个新样本，现在仍在给它们贴标签。按这个语境完成说明，不把所有动词统一。', [
                ('把已结束的过去事件单独放置', '建立种子库发生于明确的2023年，用 We set up the seed bank in 2023.；set 的过去式与原形同形，不能仅凭外形误判为现在时。'),
                ('识别连接到现在的范围', '“从那时一直到现在”说明保存工作延续到现在，可用 have preserved；若突出持续工作过程，have been preserving 也能合理表达。'),
                ('保留昨天的一次新增', 'Yesterday we added two new samples. 把新增放进已结束的昨天，一般过去时足够；前句出现完成时不要求这句跟着用完成时。'),
                ('把当下的未完过程接回来', 'We are still labelling them now. 用现在进行时说明此刻贴标签，them 回指两个样本；仍在贴标签不等于样本尚未添加。'),
            ], 'We set up the seed bank in 2023 and have preserved local varieties ever since. Yesterday we added two new samples, and we are still labelling them now.\n第二个谓语也可用 have been preserving，突出持续的保存工作；其余形式分别由明确过去与现在进行的语境支持。', '时间线可以从过去移到现在，又插入昨天的具体事件；逐句核对时间范围，比寻找一个统管全文的“标志词”更可靠。'),
        ],
        [contrast('She opened the box after she checked the label.：after 已交代先后', 'She had checked the label before we arrived.：从到达回看检查', '先发生不等于无条件必须使用过去完成时。'), contrast('While the guide was speaking, I understood the problem.：过程与状态/认知', 'While the guide was speaking, I was taking notes.：两个过程', '同时只说明时间重叠，不强迫动词采用相同的体。')],
        ['不要用最近的时间词控制所有从句。', '不要把所有同时动作统一成进行时，尤其要检查 know、believe 等状态意义。', '若两种时态均能建立合理视角，应说明差别；不要把单纯文体选择标成语法错误。'],
        ['先分句并找到各自完整谓语。', '再画事件与参照点的关系，检查时间范围是否延续到现在。', '最后核对语态、人称、数和全文逻辑，允许有依据的视角切换。'],
    ),

    # 完成时被动与情态被动
    'GRAM-0012': guide(
        'The labels have been checked. 不是一串随意堆起来的助动词：have 给出完成视角，been 让被动结构接在 have 后面，checked 说被做的事。把每一层的工作拆开，长谓语就能逐块搭好。',
        [
            concept('先确认受事，再加时间层', 'The assistant has checked the labels. 主语执行检查；The labels have been checked. 主语接受检查。不是看见 have 就一定填 been：主动完成时直接用 have/has + 过去分词，被动完成时才需要 have/has + been + 过去分词。'),
            concept('完成被动中的每个词都有来历', '现在完成被动用 have/has been done，过去完成被动用 had been done。完成助动词后要求过去分词，所以被动 be 在这里变成 been；最右侧 done 代表实义动词的过去分词，如 written、chosen、checked，不随主语再变形。'),
            concept('情态后接原形，不代表全串只剩一个词', 'must/can/should + be done 可以说要求、可能或建议；modal + have been done 把完成与被动一起纳入。must have been checked 常表示“推断已经被检查过”，must be checked before use 常表示“使用前必须检查”。先读意义，不能把所有 must 当作要求。'),
            concept('been 与 being 按所在层级分工', 'The labels are being checked. 是正在接受检查；The labels have been checked. 是从现在看已完成的检查。being 由进行结构 be + -ing 要求，been 由完成结构 have + 过去分词要求。需要保留动词搭配的介词或小品词，如 has been looked after、must be handed in。'),
        ],
        [
            example('一批已检查，一批正在检查', '原创现场说明：技术员已经检查完A组传感器，正在检查B组。请把注意力放在传感器上，分别写“已经检查完”与“现在正在检查”；再说明截至昨天中午已检查完时怎样改。', [
                ('确定主语与动作关系', 'Sensors 是接受 check 的对象，主动事件可以还原为 The technician checks the sensors.；把传感器放到主语位置后，两句都需要被动。'),
                ('搭现在完成被动', 'A组检查结果在现在已就绪，用 have been checked。sensors 是复数，选 have；have 后接 been，再接 checked，不能遗漏中间的被动层。'),
                ('搭现在进行被动', 'B组此刻仍在检查，用 are being checked。are 对应复数，being 呈现过程；换成 have been checked 会把正在进行说成已有完成结果。'),
                ('把完成视角移到过去', '如果改成“截至昨天中午”，锚点是过去中午，用 had been checked；been checked 的被动核心保留，只有完成助动词与参照点一起变化。'),
            ], 'The sensors in Group A have been checked. The sensors in Group B are being checked now.\n若说截至昨天中午A组已检查完：By noon yesterday, the sensors in Group A had been checked.\n三种完整链分别是 have been checked、are being checked、had been checked。', '把左侧助动词看作逐层要求：have 后接过去分词 been，进行的 be 后接 being；不要只因右端都是 checked 就说三句同义。'),
            example('“肯定已经送到”与“必须保持密封”', '原创情境：仓库记录显示两箱样品已签收，空运箱也已摆在指定房间。工作人员据此推断样品已送达；操作说明另要求样品在检测前保持密封。用 must have been delivered 和 must be kept 分别表达。', [
                ('先判断两个 must 的用途', '第一处从签收记录等证据推出已经发生的送达，是推测；第二处说明处理样品的要求，是义务。相同情态动词不保证相同意思。'),
                ('为推测加先时关系', '送达先于现在作出的判断，因此用 must have ...；must 后的 have 保持原形，不能因 samples 是复数或单数而改成 has。'),
                ('为两个受事主语补齐被动', '样品被送达，用 have been delivered；样品被保持密封，用 be kept sealed。keep 的过去分词是 kept，sealed 补充样品应保持的状态。'),
                ('核对时间词与判断力度', 'already 支持第一句回看已发生的事；until testing 说明第二句要求持续到检测。第一句仍是基于证据的强推断，不等于说话者亲眼见到全部送达过程。'),
            ], 'The samples must have been delivered already. They must be kept sealed until testing.\n第一句：样品想必已经送到；第二句：检测前必须保持密封。第一句有完成层 have been，第二句直接是情态被动 be kept。', '改成 should have been delivered，既可能说预计应已送达，也可能在未送达语境中指本该送达；先解释情态意义，再检查被动形式。'),
        ],
        [contrast('The team has repaired the lamp.：团队实施修理', 'The lamp has been repaired.：灯接受修理', '同是完成时，只有被动句需要被动 be 的过去分词 been。'), contrast('It must be checked before use.：使用要求', 'It must have been checked already.：根据证据推测先前已检查', 'be 与 have been 的差别涉及时间视角，must 的意义也须结合语境。')],
        ['不要看到 has/have 就自动填 been，先确认主语与动词的关系。', '不要写 must been checked 或 must has been checked；情态后需要原形 be 或 have。', '检查完整动词组合，handed in、looked after 等不能只保留过去分词而丢掉后半部分。'],
        ['先辨主动或被动，再确定普通、完成或进行视角。', '从左到右搭助动词，从右到左核对实义动词与受事关系。', '情态、完成、被动可以叠加，但每个词的形式都有上一级要求。'],
        anatomy=[
            {'text': 'The samples', 'role': '受事主语', 'note': '样品接受送达，不是样品送别的东西。'},
            {'text': 'must', 'role': '情态推断', 'note': '由签收等证据作强推断；后面要求原形 have。'},
            {'text': 'have', 'role': '完成层', 'note': '回看先于现在判断的送达；后面要求过去分词 been。'},
            {'text': 'been', 'role': '被动 be 的形式', 'note': '被动 be 接在 have 后成为 been。'},
            {'text': 'delivered', 'role': '实义动词过去分词', 'note': '与 been 一起说明样品被送达。'},
            {'text': 'already', 'role': '时间提示', 'note': '强调已经发生；整串谓语为 must have been delivered。'},
        ],
    ),

    # 情态动词表推测
    'GRAM-0014': guide(
        '推测不是看见一点线索就下结论。先问证据支持到哪一步：只是可能，按正常情况预计如此，还是已经有很强理由相信或排除？再用情态动词把这份把握说出来。',
        [
            concept('推测是说话者对证据的判断', 'must 常表示根据证据作强肯定推断，may/might/could 可表示一种可能，cannot/can’t 可表达强否定推断。它们不是固定的百分比刻度；may 与 might 的差别不能一律换算为精确概率，证据也可能让原判断后来被修正。'),
            concept('先判断现在状态、进行过程还是先前事件', 'must be inside 推断现在在里面，might be waiting 推测正在等，must have left 推断先前已经离开。have + 过去分词把被推测事件放到参照点之前；情态动词本身不能独自完成这个时间定位。'),
            concept('should 既能说期待，也能说本该', '按正常行程预计车现在已经到站，可说 It should have arrived by now.；若后文明确没到，这份期待落空。You should have checked the date, but you did not. 则评价过去本该检查。不能看到 should have done 就直接认定责备，更不能自动认定没做。'),
            concept('否定范围与其他情态意义要分开', 'may not be open 表“可能没开”，can’t be open 表强烈认为不可能开着。must not touch 通常是禁止触摸，不等于“不可能摸过”。某些语域中 must not 也可有否定推断读法；基础表达要明确“不可能”时用 can’t/couldn’t，更不易混淆。'),
        ],
        [
            example('少量线索与直接确认支持不同把握', '原创情境：先看到阅览室的窗灯亮着，猜值班员还在；随后收到值班员“我正在阅览室整理书”的实时信息。另有记录显示她昨晚七点一直在另一座城市参加活动直到九点，不可能八点亲自在本校领书。分别组织三个判断。', [
                ('不把灯亮当成排他的证据', '灯亮也可能是定时灯或别人开灯。只有这一条线索时，The attendant may still be in the reading room. 更符合保留其他可能性的意思。'),
                ('用新证据调整表达力度', '实时信息明确说正在阅览室，可以作强判断 She must be there now.；也可直接报告 She says she is there.。must 标记的是据此推断，而非“必须待在那里”的命令。'),
                ('给被排除的事件定位时间', '要否定的是昨晚八点亲自领书这件过去事件，需用 can’t have collected，不用 can’t collect 来模糊过去时点。'),
                ('核对否定证据是否覆盖全时段', '题设已说明七点到九点在另一城市，覆盖八点并排除本人到校；若只有九点的一张照片，就不足以自动排除八点的所有可能。'),
            ], 'The attendant may still be in the reading room. With her message as evidence, we can say: She must be there now.\nShe can’t have collected the books here in person at eight last night.\n前两句由证据变化调整把握；最后一句用 can’t have collected 排除特定过去事件。', '答案中的“一定/不可能”必须有题干证据支持。先检查时间、地点、人物是否匹配，再选择强度，避免把语法正确与推理可靠混为一谈。'),
            example('同一个 should have，可以期待，也可以评价', '原创对话A：快递通常两天到，周一已寄出，现在周四，尚未查物流。A说：The parcel should have arrived by now.\n原创对话B：你明知周三是截止日，却拖到周四才寄。B说：You should have posted it earlier.\n两句是否都能译成“本该做却没做”？', [
                ('查A有没有提供未到达事实', 'A只给正常用时和寄出时间，没有说快递确实没到。should have arrived 是按惯常情况预计已经到达，不能擅自加“其实还没到”。'),
                ('确定A的时间视角', 'arrive 被放在现在这个判断点之前，所以用 have arrived。should 带的是正常情况下可期待的结果，并非百分之百证实。'),
                ('查B的已知事实与评价', 'B明确知道周四才寄、截止在周三，事实与“更早寄出”的理想做法不符。should have posted 在这里表示本该更早寄，是建议或责备性的回顾。'),
                ('用后续信息验证两种读法', 'A若继续说 I have not checked yet，期待读法很清楚；B若继续说 Now it is too late，评价读法更明确。不能离开上下文只凭结构认定语气。'),
            ], 'A：包裹按理现在应该已经到了，实际是否到达尚未核实。\nB：你本来应该更早寄，题设已知你没有及时寄。\n两句都有 should have + 过去分词，但只有B的语境明确支持“本该却没做”。', '读 should have、could have、might have 时，把“结构允许的意思”与“此语境确立的事实”分开；用后文核实结果，别自动补出否定事实。'),
        ],
        [contrast('The office may not be open.：可能没开', 'The office can’t be open.：强烈判断不可能开着', '否定的范围与判断强度不同。'), contrast('You must leave now.：要求离开', 'You must have left before the rain.：推断先前已离开', '同一个 must 需要按语境与后续结构辨义。')],
        ['不要把灯亮等可有多种解释的线索当作绝对证明。', '不要给 may、might、could 生造固定概率数字或永远不变的强弱顺序。', '不要把 should have done 一律标成责备，也不要把 mustn’t 的所有实际用法一概判错。'],
        ['先确定证据、判断对象和证据覆盖范围。', '再选择可能、期待、强推断或强排除。', '最后用 do/be doing/have done 明确被判断事件的时间关系。'],
    ),

    # 虚拟语气
    'GRAM-0015': guide(
        'If I had a larger desk ... 不一定是在回忆过去的桌子。英语会用过去形式拉开与现实的距离。先辨“假设发生在哪个时间”，再辨说话者把它当现实可能、较远设想，还是对过去事实的改写。',
        [
            concept('过去形式可以表达心理距离', 'If I had more space now, I would keep the model. 说现在的假设，had 不是过去时间。If we moved the exhibition next month, more people could attend. 可以是较远的未来设想，不一定已经证明绝无可能。不要把所有虚拟条件都解释成已知虚假。'),
            concept('条件时间与结果时间分别确定', '过去反事实常用 if + had done，结果若也在过去，用 would/could/might have done。结果若在现在，则可用 would/could/might + 原形，如 If I had saved the map, I would have it now.；不能见 had done 就强迫主句也谈过去。'),
            concept('were、was 与语域', '正式假设中 If I/he/she were ... 是稳妥写法，If I were you 是常用建议。非正式表达中也能见到 was，不能把所有 if I was 都判错；If I was rude yesterday, I apologise. 还可能是对未知过去事实的开放条件，根本不是“假装我是你”。'),
            concept('愿望与假设不只靠套一个公式', 'wish + 过去形式常表达对现在的愿望，wish + had done 回顾过去遗憾。条件句中的 would 表预想结果，could 强调能做到或可能做到，might 更保留。未来用 were to 可把设想写得较正式；if + should 常表示万一，主句也可用祈使句或 will。'),
        ],
        [
            example('改写同一个过去失误，结果可以落在昨天或现在', '原创事实：昨天你没有备份设计文件，随后电脑故障，文件丢失；现在仍拿不出草图。写两种假设：若昨天备份，就不会在故障时丢文件；若昨天备份，现在就有草图。', [
                ('明确已知现实与想象改动', '已知过去事实是没有备份。两句都把过去改成“做了备份”，因此 if 从句用 If I had backed up the file yesterday，不用 had backed 表现在。'),
                ('第一句把结果放回过去事故', '第一种结果是昨天故障时不丢文件，与条件同处过去。用 I would not have lost it when the computer failed.，would 后接 have，lost 是过去分词。'),
                ('第二句把结果放在现在', '第二种结果是现在手上有草图，主句用 I would have the sketch now.；这里 have 是“拥有”的原形，后面不是过去分词，不能误认成缺失了分词的完成结构。'),
                ('检查两句是否保留原意', '第一句改变过去损失，第二句改变当前状态。它们由同一个过去条件引出，却不应该被统一为同一主句形式；now 与事故时点提供关键证据。'),
            ], 'If I had backed up the file yesterday, I would not have lost it when the computer failed.\nIf I had backed up the file yesterday, I would have the sketch now.\n前句是假设过去条件与过去结果；后句是假设过去条件与现在结果的混合条件句。', '分别给 if 从句和主句标上“过去/现在/未来”，尤其区分 would have + 名词 与 would have + 过去分词：相同 have 可能承担不同工作。'),
            example('未来尚未确定，不能说成“与未来事实相反”', '原创讨论：下月展览是否搬到大厅还没决定。你提出较远的设想：“如果我们把展览搬到大厅，就能展示更大的模型。”另想表达现在空间太小的愿望，以及对上周没有测量的遗憾。', [
                ('识别这不是已经发生的事件', 'next month 指尚未到来的时间，搬展览仍可讨论。If we moved ... 用过去形式表达设想距离，不是说“我们上个月搬过”，也不是断言下个月绝不搬。'),
                ('选择与目标吻合的主句情态', '有更大场地就能够展示更大模型，用 we could display a larger model。could 侧重具备条件后的能力，不必硬改成 would 来满足唯一公式。'),
                ('把现在的愿望放在现在', '现在空间不足，希望更宽敞，可写 I wish we had more space.；had 在这里谈现在拥有的空间，并非自动回忆过去。'),
                ('把过去遗憾再向前区分', '上周没有测量已经是过去事实，希望那时做过，可写 I wish we had measured the room last week.；had measured 才明确回看当时未做的事。'),
            ], 'If we moved the exhibition to the hall next month, we could display a larger model.\nI wish we had more space. I wish we had measured the room last week.\n第一句提出未来设想，第二句表达现在愿望，第三句回顾过去遗憾。', '把 moved 换成 were to move 可使未来设想更正式；把条件换成 If we move ... 则把它作为较开放的现实可能来谈，不能只按“语法对错”抹掉这层态度差别。'),
        ],
        [contrast('If we move it tomorrow, we will need a van.：开放条件', 'If we moved it tomorrow, we would need a van.：较远设想', '两句都谈明天；形式还表达说话者如何看待这个可能。'), contrast('I wish I knew the answer.：对现在知识的愿望', 'I wish I had checked the answer.：对先前行动的遗憾', '先判所希望改变的时间，再决定过去形式或过去完成形式。')],
        ['不要把过去式外形直接翻成过去时间。', '不要把未来设想一律说成“与未来事实相反”，未来可能尚未确定。', '正式写作可优先 If I were you；遇到 was 要看语域与条件类型，不能全判错。'],
        ['先写现实情况与想象中改变的条件。', '分别确定条件和结果的时间，允许混合。', '最后选择表示结果、能力或可能的情态形式，并核对愿望的时间。'],
    ),
    # 名词性从句·whether 与 if
    'GRAM-0204': guide(
        'I wonder if the gate is open. 问的是“是否开着”；If the gate is open, we can enter. 说的是“如果开着”。先弄清从句在传递一个问题还是设置条件，再决定 whether 与 if 能不能互换。',
        [
            concept('“是否”从句承接一个待确定的问题', 'I do not know whether/if the lift works. 中整个从句是“不知道的内容”，通常两者都可以。内容从句用陈述语序 the lift works，不照搬疑问句 Does the lift work? 的倒装。that 引导陈述内容，不能无条件代替表示两种可能的 whether/if。'),
            concept('选择 whether 的关键位置', '不定式前用 whether to leave，不写 if to leave；句首用整个“是否”从句作主语时，写 Whether we leave is undecided.。正式学习写作中，介词后和 The question is ... 这类结构优先用 whether；不要把这个建议扩大成实际语言中一切相关 if 用法都绝无可能。'),
            concept('or not 的位置与整句功能', 'whether or not we go 与 whether we go or not 都能表示去或不去；宾语从句里 if we go or not 也可成立，但不写 if or not we go。Whether we go or not, the room must be cleaned. 表不论去不去都要清洁，是让步条件，并非充当 cleaned 的宾语。'),
            concept('形式主语结构不要和句首主语混淆', 'Whether the road will reopen is unclear. 与 It is unclear whether/if the road will reopen. 都可表达不确定。后者的内容后置，不能用“所有主语从句绝不用 if”误杀常见的 It is unclear if ...；还要与 If the road reopens, ... 的条件结构分清。'),
        ],
        [
            example('同一座桥：问是否开放还是设置出发条件？', '原创情境：I do not know ___ the footbridge will reopen tomorrow. ___ the footbridge reopens tomorrow, we will take the riverside route.\n第一句表达“不知道是否”，第二句表达“如果”；补全并说明 will 的差别。', [
                ('检查第一句的空缺职能', 'do not know 后缺知道与否的内容，问题是桥明天是否重开。whether/if 都能引导这个间接是否问题，不能把它误认成出发条件。'),
                ('保留内容从句的陈述顺序', '写 the footbridge will reopen，不写 will the footbridge reopen。这里明确谈明天的未知事实，内容从句使用 will 合理。'),
                ('检查第二句的逻辑关系', '第二句把重开作为选沿河路线的条件，用 If。whether 单独放在这里不会自动表达这个“如果”，需另构 whether...or not 才能说不论是否。'),
                ('把条件从句的时间习惯放回边界内', '第二句通常用 reopens 表未来条件，主句 will take 说结果。这个规则适用于此处条件从句，不应反过来删掉第一句内容从句里的 will。'),
            ], 'I do not know whether/if the footbridge will reopen tomorrow.\nIf the footbridge reopens tomorrow, we will take the riverside route.\n第一句是未知内容，第二句是未来条件，两处 if 的功能不同。', '先尝试把从句译成“这个问题：……是否……”或“在……条件下”：能否形成合理的外层关系，比看 if 的位置更有用。'),
            example('同一项决定，换位置就要重新查结构', '原创会议记录：大家尚未决定是否延长开放时间；是否延长取决于能否找到两位助手。请用 whether to、depend on whether 和句首 Whether 三种结构整理内容。', [
                ('用不定式承接行动选择', '“决定是否延长”可写 We have not decided whether to extend the opening hours.。执行延长决定的是 we，所以 whether to extend 能形成清楚的行动选择。'),
                ('为介词后补足完整是否内容', 'depends on 后写 whether we can find two assistants。这里采用正式学习写作中稳定的 on whether 结构；不把 whether 简化成 if to，也不遗漏介词 on。'),
                ('把整个问题放到主语位置', 'Whether we extend the opening hours depends on ... 中，主语是整件“延长与否”的问题，通常按单数内容处理，所以谓语用 depends。'),
                ('核对另一种位置与否定范围', '也可补充 It is still unclear whether/if we can find two assistants.，后置内容允许 if。not decided 只说决定尚未作出，不等于已经决定不延长。'),
            ], 'We have not decided whether to extend the opening hours. Whether we extend the opening hours depends on whether we can find two assistants.\n也可说明：It is still unclear whether/if we can find two assistants.\n三处 whether 分别进入不定式选择、句首主语与介词后的内容。', '遇到“whether 与 if”题，不只背从句名称；实际检查 to、介词、句首或后置位置，并回读它表达的是问题、条件还是不论两种情况。'),
        ],
        [contrast('I will find out whether she needs a seat.：查明她是否需要座位', 'If she needs a seat, I will find one for her.：以需要座位为帮她找的条件', '先问后面的内容是要查明的问题，还是行动发生的条件。'), contrast('I wonder if the hall is open or not.：or not 在末尾', 'I wonder whether or not the hall is open.：or not 紧跟 whether', '不能把第二句的 whether 换成 if 而保留 if or not 的顺序。')],
        ['不要把 if 的“如果”与“是否”当成同一个从句功能。', '不要写 whether does the lift work；间接问题用陈述语序。', 'whether to do、句首 whether 从句都是正常结构，不因看起来“不像完整疑问句”就判错。'],
        ['先确认是否内容、条件或让步条件。', '再查 to、不定式执行者、介词和从句所处位置。', '最后检查陈述语序、or not 的位置与是否存在歧义。'],
    ),

    # 状语从句·让步与原因
    'GRAM-0206': guide(
        '“因为下雨，所以转到室内”说原因；“虽然下雨，仍在室外”说预期被打破。先把事情之间的关系讲清楚，连词才有落脚点，不能见到两个不好的词就自动选转折。',
        [
            concept('原因解释为什么，让步承认障碍', 'because/as/since 从句可提供原因；although/though 从句承认一个事实，但主句给出仍然成立的另一点。让步不等于前一句是假的，主句也不自动等于作者唯一的真实态度；两部分都可能是作者认可的信息。'),
            concept('even though 与 even if 对事实的承诺不同', 'Even though the room is small, we will use it. 把房间小作为已知或已接受的事实；Even if the room is small, we will use it. 说即便小也会用，单凭这句话不承诺它确实小。实际语境可能让两者接近，但不能删除这个常见差别。'),
            concept('连接方式改变，后项结构也改变', 'although/because 后可接完整从句；despite/because of 常接名词短语或 -ing，如 despite the noise、because of the delay。despite the fact that ... 也成立。连接同一组原因与结果，不套 Because ..., so ...；连接同一让步对，不套 Although ..., but ...，但长句里不同层级可以各有连词。'),
            concept('because、since、as 不能只排“语气等级”', 'because 常把原因作为重点，并适合直接回答 why；since/as 常把原因当作背景。它们用法有重叠，since 还可表时间、as 还可表同时等。应检查是否在解释原因，而不是仅凭某个中文译词决定唯一答案。'),
            concept('no matter how 的后面不总是形容词', 'No matter how carefully we plan, ... 中 carefully 修饰 plan；No matter how we travel, ... 中 how 本身询问方式，不需要额外形容词。however hard we try 可表示让步；He was tired. However, he continued. 中 however 则是句间连接副词，结构不同。'),
        ],
        [
            example('同一场风雨，可以解释转场，也可以衬托坚持', '原创情境：室外音乐会因暴雨预报移入大厅；另一组因有防雨棚，尽管下雨仍在庭院展示模型。分别用 because 和 although 叙述，并把 because 从句改成 because of 短语。', [
                ('分清两个事件，避免错配原因', '移入大厅的是音乐会，雨棚保护的是模型展示。不能把第二组的雨棚无依据地当成第一组转场的原因。'),
                ('用原因从句解释转场', 'The concert was moved into the hall because heavy rain was forecast. 中 because 从句解释转场缘由，主句不需要另加 so 来重复连接。'),
                ('用让步从句保留看似不利的事实', 'Although it was raining, the other group displayed its models in the courtyard under a shelter. 中下雨事实没有被否认，雨棚说明展示仍可进行的条件；不要在同一主句前再补 but。'),
                ('替换为介词短语并核对结构', 'because of 后可写 the forecast of heavy rain，以名词短语表达同一原因；不能只替换连接词而留下 because of heavy rain was forecast。'),
            ], 'The concert was moved into the hall because heavy rain was forecast.\n也可写：The concert was moved into the hall because of the forecast of heavy rain.\nAlthough it was raining, the other group displayed its models in the courtyard under a shelter.\n第一组说明转场原因，第二组说明雨中仍然展示的事实。', '改写时先保护逻辑方向和事件归属，再调整从句或名词短语；语法形式改变不应偷偷改变事实。'),
            example('“已经很吵”与“即使很吵”不能混读', '原创通知A：现场已经测得施工噪声很大，活动仍继续。原创通知B：场地尚未查看，即使很吵也会继续。再补一句“不论你怎样到场，都请先到前台登记”。', [
                ('确认A接受一个现实事实', 'A已测得噪声大，用 Even though the site is noisy, the session will continue.；even though 从句承认真实障碍，主句仍成立。'),
                ('确认B只设定一个可能情况', 'B没有查看场地，用 Even if the site is noisy, the session will continue.；它说噪声不会改变是否继续的安排，不据此断言现场已经吵。'),
                ('构造不限制方式的让步', 'No matter how you get here, please register at reception first. 中 how 表到场方式，you get here 已有主谓；后面不必再强加形容词或副词。'),
                ('检查后续结论没有超出信息', 'A与B都说继续，但只有A在句中确认噪声事实；最后一句允许各种到场方式，却没有承诺所有路线耗时相同。让步范围不能扩大。'),
            ], 'A: Even though the site is noisy, the session will continue.\nB: Even if the site is noisy, the session will continue.\nNo matter how you get here, please register at reception first.\nA陈述已接受事实，B设置不影响结果的假设，末句不限制到场方式。', '阅读选项若把 even if 后面的内容改成确定事实，要回原文找额外证据；“即使出现某情况也如此”本身不证明那种情况已出现。'),
        ],
        [contrast('We left because the room was noisy.：噪声导致离开', 'We stayed although the room was noisy.：噪声没有阻止留下', '让步与原因取决于事件关系，不取决于 noisy 是否是负面词。'), contrast('Although it was late, we stayed.：从句连接', 'It was late. We stayed, though.：句末 though 表转折', 'though 可有句末副词用法，although 不能在这里照搬。')],
        ['不要把 although 与 but、because 与 so 在同一连接层重复使用；也不要断言两个词在任何长句中都不能共存。', '不要把 even if 引出的可能情况当成已证实事实。', '不要把 however 永远当成“然而”，或断言 no matter how 后必须紧跟形容词。'],
        ['先问关系是解释原因，还是承认障碍后仍成立。', '再问从句说事实、假设还是不限方式。', '最后匹配从句/短语结构，核对连接层级与标点。'],
    ),

    # 比较结构与倍数表达
    'GRAM-0303': guide(
        '“四个箱子里，B比A大”和“D在四个里最大”用的不是同一种比较。先把这一处究竟在比谁、比什么、在哪个范围里写清，再决定比较级、最高级或倍数。',
        [
            concept('每个比较都有维度、两端与范围', '比长度用 long，速度用 fast，容积用 capacity 或相应表达；不能把长两倍推成面积两倍。背景有四个对象也可只比较其中两个。比较的一端还可以是一组，或同一物体之前的状态；不能仅靠对象总数选等级。'),
            concept('相等、差异与范围内极值', 'as + 原级 + as 表同等程度，not as ... as 表未达到同等程度；比较级 + than 表差异；最高级考察给定范围内的最高/最低。the shorter of the two 中有 the 仍用比较级；my best result 已有限定词，不再加 the。'),
            concept('倍数先用数字验算再落笔', 'A is three times as long as B. 表总体长度 A/B=3，也可写 A is three times the length of B.。若B长10米，A长30米，增加量是20米，即B的两倍。避免把 three times longer than 当成不会歧义的固定换算。'),
            concept('比较结构里的词形与修饰', 'as carefully as 中用副词原级，more carefully than 中用副词比较级；easier 已是比较级，不再加 more。much、far、a little 可修饰比较级；very easy 与 much easier 不能混成 very easier。比较对象要可比，如本馆容量与另一馆的容量。'),
            concept('the more..., the less... 表相关变化', 'The more carefully you label the boxes, the less time you spend searching for them. 两个 the 分别开启比较变化，不是最高级标记。句子陈述一种关联或预期，不能只因用了这个结构就把它当成实验已证实的因果定律。'),
        ],
        [
            example('四个箱子，逐处确定真正比较范围', '原创数据：A、B、C、D四箱的容量分别是20、35、50、80升。表达：B的容量比A大；D在四箱中容量最大；只在A与B之间选，我们选容量较小的那个。', [
                ('先统一比较维度', '数据是容量，不是箱子外形长度或重量。为避免“大”指代不清，用 capacity 表容量，或明确说 the box with a ... capacity。'),
                ('只比较B与A', '35大于20，这一处只有B与A两个比较端，用 Box B has a greater capacity than Box A.；背景还有C和D不要求此处用 greatest。'),
                ('把D放进四箱的整体范围', '80是20、35、50、80中最大值，可说 Box D has the greatest capacity of all four.；of all four 明确极值范围，不能省略范围后随意扩张到所有箱子。'),
                ('处理两者中较小而非四者最小的问法', '在A与B之间选，the smaller one 指A。the 是限定两者中的那一个，不会自动把 smaller 推成 smallest；核对选择为20升。'),
            ], 'Box B has a greater capacity than Box A. Box D has the greatest capacity of all four. Of Boxes A and B, we chose the smaller one.\nB对A用比较级；D在四者中用最高级；末句A与B中较小者是A。', '同一段的每个空都重新圈比较对象与范围；不能因为段首出现 four，就把所有比较形式统一成最高级。'),
            example('长度倍数不能代替面积倍数', '原创设计：旧展板长2米、宽1米；新展板长6米、宽2米。分别说明新旧长度比、面积比，以及长度增加了多少；用明确英语表达总体倍数。', [
                ('把长度与面积分别列出', '长度只比6与2；面积要先计算，旧板2×1=2平方米，新板6×2=12平方米。两项量单位不同，不能混用一组倍数。'),
                ('计算长度总体倍数', '6÷2=3，所以长度是原来的三倍，写 three times as long as 或 three times the length of。as ... as 的中间是原级 long，不是 longer。'),
                ('计算面积总体倍数', '12÷2=6，面积是原来的六倍，可写 has six times the area of ...。宽度也增加了，因此三倍长度没有保证三倍面积。'),
                ('区分总体与增加部分', '长度差6−2=4米，增加部分为旧长度的两倍，即增加200%。这与“总体300%”不同；用具体差值能避免倍数比较词的歧义。'),
            ], 'The new board is three times as long as the old one. It has six times the area of the old board. It is four metres longer than the old board.\n总体长度3倍，面积6倍，长度增加4米（增加200%）。', '先写“新值/旧值”与“新值−旧值”，再选择 times as ... as 或 longer by/longer than 的差值表达；碰到 larger 还需确认指长、面积还是容积。'),
            example('比较的是检查方式与查找时间', '原创建议：给储物箱标注得越仔细，之后查找所需时间越少。用 the...the... 结构表达，并说明为什么第一部分用 carefully、第二部分用 less。', [
                ('给第一部分找被修饰动作', '需要比较的是 label 的执行方式“仔细地”，用副词 carefully，不能只因空靠近 boxes 就填形容词 careful。'),
                ('写出第一项程度的增加', 'carefully 的比较级用 more carefully，所以第一部分为 The more carefully you label the boxes。the 后并不总是最高级。'),
                ('写出第二项数量的减少', '比较的是所需 time 的多少，这里 time 不可数，用 less time。不能按箱子的可数性选择 fewer，因为 fewer/less 直接限定的是 time。'),
                ('回读两个变化的方向', '第一项更仔细，第二项更少时间，写 the less time you need to find things later。它是实用建议中的预期关系，不声称所有场景查找时间必按固定比例下降。'),
            ], 'The more carefully you label the boxes, the less time you need to find things later.\ncarefully 修饰 label；more carefully 表方式比较；less 限定不可数的 time。', '相关比较可以两边都增加，也可以一增一减。各自确定被比较的量和词性，不要套成两个 more 就结束。'),
        ],
        [contrast('B is larger than A.：两个比较端', 'D is the largest of the four.：范围内极值', '决定等级的是该处比较关系，不是背景对象总数。'), contrast('A is twice as long as B.：A/B=2', 'A is two metres longer than B.：A−B=2米', '总体倍数与差值是不同量；单位和基准要写清。')],
        ['不要把 as more carefully as、more easier 混成双重比较标记。', '不要看到 the 就机械填最高级；the shorter of two 与 the more... 都是反例。', '不要把长度、面积、容量或“增加了”与“是原来的”混为同一比较。'],
        ['先圈比较维度、两端和范围。', '再选原级、比较级、最高级或相关变化结构。', '涉及倍数时用数据验算总体与增量，最后核对词形、限定词及单位。'],
    ),

    # 倒装句
    'GRAM-0401': guide(
        '倒装先要找触发条件，再决定搬动哪一块。Only after the lights came on did we see the sign. 里面只把主句的助动词放前面，不把每个从句都倒过来。',
        [
            concept('部分倒装搬动助动词，不是颠倒所有词', 'Never have we seen this pattern. 把已有的 have 放在主语前；Little did we know ... 没有现成助动词时借 did，实义动词回原形 know。be 作限定谓语时可直接前置，如 Never was the room so quiet.；不是一律额外加 do。'),
            concept('否定或限制状语前置才触发相应变化', 'Only after lunch did we start.、Not until noon did we start. 把限定时间的状语放句首，主句部分倒装。Only Mei knew the code. 中 only 修饰主语，不倒装；Nobody knew the code. 的否定主语也不触发同一种倒装。'),
            concept('从句边界决定哪一层倒装', 'Only when the alarm stopped did we enter. 中 when 从句保留 the alarm stopped；倒装发生在主句 did we enter。not only 若前置并修饰整个分句，常用 Not only did ... but ...；若连接两个主语，如 Not only Mei but also Ben arrived，则不能见 not only 就倒装。'),
            concept('固定结构仍要保留时态与意义', '表示“刚一……就……”常用 Hardly had ... when ...、No sooner had ... than ...；不能由配对词断言所有语境只能过去完成。so/neither + 助动词 + 主语 可表示另一对象也如此/也不如此，助动词须匹配原句。Here comes the bus. 是另一类地点呈现的完全倒装，代词主语通常写 Here it comes.。'),
        ],
        [
            example('直到灯亮，倒装的是看到标志的主句', '原创原句：We did not notice the exit sign until the backup lights came on.\n将 not until 引导的整个时间部分前置，保留“灯亮之后才注意到”的意思。', [
                ('先分两层事件', '主句是 we did not notice the exit sign；until 后的 the backup lights came on 是时间从句。先标边界，才知道倒装作用在哪层。'),
                ('把带否定意义的时间整体前置', '前置为 Not until the backup lights came on。not 要与 until 一起表示“直到……才”，不能只搬 until 而保留主句 not 导致另一个结构。'),
                ('给主句保留过去时助动词', '原主句有 did，放到 we 前形成 did we notice。notice 回原形，不能写 did we noticed；前置的 not 已承担对应否定，不再写 did we not notice。'),
                ('让内层从句保持正常语序', '灯亮的从句仍是 the backup lights came on，不改成 did the backup lights come on。最终句的焦点是开始注意到的时间，不改变两事件先后。'),
            ], 'Not until the backup lights came on did we notice the exit sign.\n直到备用灯亮起，我们才注意到出口标志。主句为 did we notice，until 从句保持 the backup lights came on。', 'Only after we checked the diagram did we understand it. 同样只倒主句；先用括号框住前置状语整块，再处理其后主句。'),
            example('only 修饰谁，决定要不要倒装', '原创事实：只有Anya找到了备用钥匙。发现钥匙之前，她先检查了外套口袋；检查后她才找到了钥匙。用 Only Anya 与 Only after ... 分别表达，再写“Ben没有看到钥匙，Kai也没有”。', [
                ('第一句把 only 贴在主语上', 'Only Anya found the spare key. 限定找到的人是谁，only 不在修饰一个前置状语，所以主语与谓语保持通常顺序，不加 did。'),
                ('第二句把 only 贴在时间条件上', 'Only after she checked her coat pocket 限定发现的时机，放句首后，主句用 did she find the spare key。第二句的 find 不再用 found。'),
                ('为“也没有”找到原句助动词', 'Ben did not see the key. 使用过去时否定 did not。换一个主语说同样否定，用 neither did Kai，不能用 neither does Kai 改成现在，也不重复 not。'),
                ('核对形式服务于不同信息重点', 'Only Anya 强调人；Only after ... 强调时间；neither did Kai 把否定扩展到另一人。它们不是见到 only/neither 就按同一模板机械交换词。'),
            ], 'Only Anya found the spare key. Only after she checked her coat pocket did she find it. Ben did not see the key, and neither did Kai.\n第一句不倒装；第二句主句部分倒装；第三句借与 did not see 匹配的 did 表示Kai也没看到。', '遇到 Not only Anya but also Ben found the key.，配对结构连接两个主语，同样不套 Not only did Anya ... 的句子级倒装；先判作用范围。'),
        ],
        [contrast('Only the caretaker opened the door.：only 限定主语', 'Only then did the caretaker open the door.：only 限定前置状语', '触发条件不仅是句首出现 only，还包括它的句法职能。'), contrast('Never had she seen the room.：已有 had 前置', 'Rarely did she enter the room.：补 did，enter 回原形', '搬动第一个限定助动词；没有时才按结构补 do/does/did。')],
        ['不要把 not until / only when 内层从句一起倒装。', '不要写 did she found；did 已承担过去时，实义动词用原形。', '不要把否定主语、only 修饰主语、代词出现在 here 后的情况都套成状语前置倒装。'],
        ['先判触发词实际修饰主语、状语还是整个分句。', '圈出主从句边界，只移动需要倒装的一层。', '核对助动词、时态、主语与原形动词，最后还原普通句检验意思。'],
        anatomy=[
            {'text': 'Not until the backup lights came on', 'role': '前置时间状语', 'note': '整个 until 从句一起前置，内部仍是主语 the lights + 谓语 came on。'},
            {'text': 'did', 'role': '主句助动词前置', 'note': '承担过去时；不是在询问，倒装由前置 not until 触发。'},
            {'text': 'we', 'role': '主句主语', 'note': '真正注意到出口标志的人。'},
            {'text': 'notice', 'role': '主句实义动词原形', 'note': 'did 已表示过去，notice 不再改成 noticed。'},
            {'text': 'the exit sign', 'role': '主句宾语', 'note': '被注意到的对象；连回主句为 did we notice the exit sign。'},
        ],
    ),

    # 强调句
    'GRAM-0402': guide(
        'Mira found the note in the drawer on Tuesday. 可以把重点放在“谁”“哪里”或“哪天”。强调句不是凭空增加一个事实，而是把原来的一部分单独照亮，让听者知道正在纠正或突出什么。',
        [
            concept('先有完整命题，再挑焦点', 'It was Mira who/that found the note. 把 Mira 突出；It was in the drawer that Mira found the note. 突出地点。常见 it-cleft 用 It is/was + 焦点 + that/who + 其余内容，不能漏掉原命题所需的主语或宾语。'),
            concept('人可用 who，时间地点看结构', '强调人常用 who 或 that；本课标准强调状语模式保留介词并用 that，如 It was on Tuesday that ...。不能看到 Tuesday 就机械改 when，也不能把 in the drawer 的 in 丢掉。其他含 when/where 的普通关系从句应按自身结构判断。'),
            concept('还原普通句是检查工具，不能只是删字', '将焦点放回原本位置，恢复普通语序和必要的人称形式，再看是否表达同一命题。比如 It was this note that Mira found. 还原为 Mira found this note.，不能只删 It was 和 that 后要求原词序不变。还原成功也不能单独证明一切含 it 的句子都是强调句。'),
            concept('区分形式主语、关系从句和动词强调', 'It is clear that the note is old. 中 clear 评价整个事实，是形式主语结构，不是突出某个参与者。The drawer, which was locked, was empty. 去掉关系从句仍可成句，说明“删除后完整”不是强调句专属。强调过去动作本身可用 Mira did find it.，不是把 found 单独塞进 It was ... that。'),
        ],
        [
            example('同一个发现事件，分别纠正人和地点', '原创事实：Mira周二在抽屉里发现了一张便条。有人误说是Jon发现的，另有人误说便条在书里。分别用强调句纠正这两点，并还原普通句核对事实。', [
                ('列出不可丢的信息', '原事件是 Mira found a note in the drawer on Tuesday.；发现者、物品、地点和时间各有位置，两次改写只改变强调重点。'),
                ('把发现者作为第一句焦点', '焦点 Mira 指人，写 It was Mira who/that found the note in the drawer on Tuesday.。后面的 found 仍然有 who/that 对应的主语，不需要再添加 she。'),
                ('把完整地点短语作为第二句焦点', '写 It was in the drawer that Mira found the note on Tuesday.。焦点包含 in；若写 It was the drawer that Mira found the note ...，会破坏地点关系。'),
                ('把两句重新组织回普通语序', '两句都能恢复 Mira found the note in the drawer on Tuesday.。第一句纠正谁，第二句纠正在哪里；都没有说发生时间改变，也没有声称找到了别的东西。'),
            ], 'It was Mira who found the note in the drawer on Tuesday.\nIt was in the drawer that Mira found the note on Tuesday.\n前一句 who 可换成 that；后一句按这个强调地点的结构用 that，并保留 in。', '改写后用“到底在纠正哪一项信息”检查焦点，再还原完整命题。焦点变化不应使介词、宾语或事件参与者消失。'),
            example('都含 it/that，功能却不是一回事', '原创三句：① It was in the west hall that we displayed the model. ② It was obvious that the model needed repairs. ③ The west hall, which had just reopened, was crowded.\n区分强调句、形式主语句、含关系从句的句子；解释为什么“删掉一些词仍成句”不够用。', [
                ('第一句寻找可移回的焦点', 'in the west hall 是展示地点，把它放回得到 We displayed the model in the west hall.。It was ... that ... 单独突出地点，是强调句。'),
                ('第二句寻找被评价的完整内容', 'obvious 评价的是“模型需要修理”这个事实，可理解为 That the model needed repairs was obvious.。这里不是把 obvious 放回原事件的地点或宾语位置，而是形式主语后接内容。'),
                ('第三句寻找被修饰的先行对象', 'which had just reopened 补充介绍 the west hall。去掉后 The west hall was crowded. 仍完整，直接反驳“关系从句一删就不能成句”的机械判据。'),
                ('用功能而非外形完成分类', '第一句重组同一事件来突出地点；第二句作评价；第三句补充名词信息。它们都能进行某种删减或重组，但那不是同一种操作。'),
            ], '① 强调句，焦点是 in the west hall。\n② 形式主语结构，that 从句提供“明显”的具体内容。\n③ 主句带非限制性关系从句，which 回指 the west hall。\n应结合焦点、评价关系和修饰对象分类，不能只做机械删词。', '遇到 It was ... that ...，先问后半句在解释一个事实、修饰一个对象，还是为焦点留下位置；还原只是验证的一部分，必须回到意思。'),
        ],
        [contrast('It was not until noon that we opened the hall.：强调时间', 'Not until noon did we open the hall.：状语前置倒装', '强调句 that 后通常保留 we opened；不能把两种结构叠成 that did we open。'), contrast('She did check the figures.：强调检查动作', 'It was the figures that she checked.：强调检查对象', '动词强调与 it-cleft 焦点不同，不能用同一个填词框架。')],
        ['不要把地点或时间短语中的介词删掉，再只靠 that 补救。', '不要只按人、时间、地点的意义选 who/when/where，先判断是否是本课的强调结构。', '不要把“关系从句删去后主句仍完整”误判为强调句，也不要把所有 it...that 都归为强调句。'],
        ['先写普通句，确定要突出谁、什么或哪个状语。', '保留焦点所需介词与原事件成分，再组 It is/was ... that/who ...。', '用完整还原和语义分类双重核对，区别形式主语、关系从句与倒装。'],
        anatomy=[
            {'text': 'It was', 'role': '强调框架开头', 'note': '此句单独突出展示地点；与 It was obvious that ... 评价事实的结构不同。'},
            {'text': 'in the west hall', 'role': '地点焦点', 'note': '保留介词 in，回答究竟在哪里展示。'},
            {'text': 'that', 'role': '连接剩余命题', 'note': '在这个强调地点的标准模式中用 that，不因 hall 是地点就换 where。'},
            {'text': 'we displayed the model', 'role': '其余事件内容', 'note': '还原为 We displayed the model in the west hall.，主语、动词、宾语都保留。'},
        ],
    ),

    # 省略与独立主格
    'GRAM-0403': guide(
        'When invited, Lina usually accepts. 的 invited 从Lina身上找执行关系；The invitations sent, Lina checked the room. 则先说请柬已经寄出。相似的短短分词结构，有的借主句主语，有的自带主语，不能只看词尾。',
        [
            concept('还原省略，先找被省去的人与 be', 'When asked about the route, Jo opened the map. 可按 When Jo was asked ... 理解。asked 为被动关系，Jo 是被问者；主从句主语一致且结构许可时，可省去从句主语与 be。不是所有重复主语都能任意删，改写后仍须结构自然且无歧义。'),
            concept('省略还有 it is 等常见模式', 'If necessary, call the office. 可理解为 If it is necessary ...，隐含主语并不是命令句里的 you。While waiting, read the notice. 常与主句行动者相连。先识别具体结构，不把“必须与主句主语相同”扩张为所有省略现象的绝对规则。'),
            concept('独立结构带着自己的名词与述语', 'The inspection complete, we opened the doors. 中 complete 说明 inspection，we 是另一个分句的主语。独立结构可用分词、形容词或介词短语补充背景，不都有被省掉的有限动词。它虽不独立成一个通常的陈述句，却有自己的主语关系，不能直接判为悬垂。'),
            concept('with 结构也要分析内部关系', 'With the rain falling heavily, we stayed inside. 中 rain 是 falling 的主体；With the equipment packed, we left. 中 equipment 是 packed 的受事。with 引入的结构与无 with 独立结构在术语分类上可以区分，学习时共同点是必须找到内部主体，不把分词硬套到主句主语上。'),
            concept('避免悬垂，不能只靠“意思猜得出”', 'Walking into the room, the display caught my eye. 容易让 walking 错连到 display；清楚写法是 Walking into the room, I noticed the display.，或 When I walked into the room, the display caught my eye.。有些约定俗成的评注短语另有规则，本课不把所有无主语短语一概禁用。'),
        ],
        [
            example('谁被提醒，谁在等待？', '原创原句：When the visitors were reminded to stay behind the line, they stepped back. While the visitors were waiting, they read the safety notice.\n分别缩减从句，并解释 reminded 与 waiting 的主动/被动差别。', [
                ('确定两句的主语对应', '两个从句主语都是 the visitors，两句主句的 they 也指同一批游客。省略前先确认这个指代，不能只因词形接近就假设一致。'),
                ('缩减第一句的被动结构', 'were reminded 中游客是被提醒的人，省略 the visitors were 后保留 When reminded ...。若改成 When reminding ...，会让游客变成提醒别人的人，意义改变。'),
                ('缩减第二句的进行结构', 'were waiting 中等待由游客自己进行，省略主语和 were 后保留 While waiting ...。不写 waited 来套第一句的词尾，因为两者语态关系不同。'),
                ('逐句还原验证执行者', 'When reminded 的隐含主语从主句 they 补回游客；While waiting 同样补回游客。主句 stepped back 与 read 都保留过去事件，缩减不会单独改变主句时态。'),
            ], 'When reminded to stay behind the line, the visitors stepped back. While waiting, they read the safety notice.\n第一句隐含“游客被提醒”，第二句隐含“游客正在等”；reminded 与 waiting 的差异由内部关系决定。', '若主句换成 The line was easy to see，就不能照搬 When reminded ... 让 line 成为被提醒对象；明确写出从句主语才能避免错连。'),
            example('设备被装好，雨正在下，各有自己的主体', '原创情境：设备已经打包装好，志愿者准备离开；外面雨下得很大，他们因此在门口等候。用 The equipment packed 和 With the rain falling heavily 分别作背景，并解释为什么不算“主语不一致的错误”。', [
                ('先读第一块的内部主谓关系', 'The equipment packed 中 equipment 是被打包的对象，packed 表示打包完成的背景状态；它不是让 volunteers 被打包，也不是 equipment 自己打包别的东西。'),
                ('把主句放在自己的层级', 'the volunteers were ready to leave 说明志愿者准备离开。equipment 与 volunteers 不同，但前一结构已经明说自己的主体，所以不是一个找不到执行者的裸分词短语。'),
                ('拆出 with 结构内部的主动过程', 'With the rain falling heavily 中 rain 是 falling 的主体，雨自己下，用 falling。不能写 with the rain fallen heavily 把这里的进行背景任意换成完成。'),
                ('用完整从句检验关系但不假称原文有连词', '可释义为 After the equipment had been packed, ... 与 As it was raining heavily, ...。after/as 是对本情境关系的解释；原短语本身可随语境表达时间、原因或伴随，不总能唯一还原出一个连词。'),
            ], 'The equipment packed, the volunteers were ready to leave. With the rain falling heavily, they waited by the entrance.\n前一独立结构自带 equipment，后一 with 结构内部有 rain，均与主句 volunteers/they 分层，不能仅因主体不同就判成悬垂。', '先找有没有明确的内部主体，再看主动、被动、完成或状态；若只有 Packed ... 而主句是 volunteers，则要重新检查究竟谁被打包。'),
        ],
        [contrast('While checking the names, I found a duplicate.：检查者从 I 补出', 'The names checked, I closed the list.：names 自带内部主体，表示已检查', '裸分词结构与自带主体结构的解释路径不同。'), contrast('When necessary, we will ask for help.：可按 when it is necessary 理解', 'When invited, we will attend.：可按 when we are invited 理解', '省略的内容由具体结构决定，不是每次都补主句主语加 be。')],
        ['不要把所有独立结构都误还原为“省略了同一个主语”，也不要把主体不同一律判错。', '不要看到 -ed 就机械译成过去；packed 在此是被动/完成背景，时间由主句与情境共同确定。', '改写时要确认谁做、谁受，并检验标点前的结构是否只是附加背景而非缺连接词的两个完整主句。'],
        ['先判断短语省去主体，还是本来就带内部主体。', '还原或释义时核对主动、被动、状态与时间关系。', '分清独立结构、with 结构和悬垂风险；清楚的完整从句也是可靠写法。'],
        anatomy=[
            {'text': 'The equipment', 'role': '独立结构的主体', 'note': '这是接受打包的设备，不从主句借 volunteers。'},
            {'text': 'packed,', 'role': '背景述语', 'note': '过去分词说明设备已打包，逗号标出背景结构的边界。'},
            {'text': 'the volunteers', 'role': '主句主语', 'note': '主句说志愿者，与前一结构的 equipment 分开。'},
            {'text': 'were ready to leave', 'role': '主句谓语与表语', 'note': 'were 承担主句过去时，ready to leave 说明志愿者准备离开。'},
        ],
    ),

    # 构词法：词性转换与派生
    'GRAM-0501': guide(
        'The explanation was clear. 和 She explained it clearly. 都讲“清楚”，但一个在评价说明，一个在描述解释的方式。构词先从句子里的工作入手，再查意义和词形，不靠空格旁边的一个词猜后缀。',
        [
            concept('先确定整块结构，再决定词性', 'The careful inspection took an hour. 中 inspection 是主语中心，careful 修饰它；The inspector worked carefully. 中 carefully 修饰 worked。介词后可以接名词短语或 -ing 等，名词短语内部还可有形容词，所以不能说“介词后第一空必是名词”。'),
            concept('词缀是线索，不是万能拼装规则', '-ness、-tion、-ment 常形成名词，-ful、-ive 等常形成形容词，-ly 常形成副词；但 friendly 是形容词，fast 可直接作副词。happy→happiness、possible→possibility 等还有拼写变化。应核对实际词族，不能任意给任意词根接后缀。'),
            concept('肯定或否定由句意决定，前缀由词汇习惯约束', 'possible/impossible、regular/irregular、comfortable/uncomfortable 各有习惯搭配。im-/ir-/il- 的形式与部分语音环境有关，但不能按首字母给所有词自动造反义词，如 believable 通常用 unbelievable，不能只见 b 就造 imbelievable。'),
            concept('派生之后还要处理数、比较与搭配', 'a useful suggestion 与 several useful suggestions 都需要名词，但后者还要复数；be responsible for 与 take responsibility for 的结构不同。词性对了，搭配、单复数或语义错了也不算完成。'),
            concept('转换词类不一定改变拼写', 'They bottle the juice. 中 bottle 是动词；a glass bottle 中 bottle 是名词。两种用法词形相同，要靠句中职能判断。这节处理完整句子中的构词、搭配与意义，不把机械背孤立后缀或词表代替句法分析。'),
        ],
        [
            example('看整个结构，别只看空前的介词', '原创情境明确指认真细致的检查。句子：The team prepared for a ___ (care) inspection. The inspector checked every joint ___ (care). A detailed ___ (explain) helped us repair the frame.\n分别确定词性、含义和最终词形。', [
                ('确定第一空的真正位置', 'for 的宾语是整个 a ... inspection，名词中心 inspection 已经给出。空格要修饰 inspection，用形容词 careful，不能因前面出现介词就再造一个名词。'),
                ('确定第二空修饰的动作', 'checked every joint 是检查每个接头，空格描述检查方式，用副词 carefully；不是因空前 joint 是名词就填形容词。'),
                ('给第三空补主语中心', 'A detailed ... 是主语名词短语，helped 是谓语。explain 是动词，需要派生成名词 explanation，不能写 explaination；detailed 修饰这个名词。'),
                ('回读意义与数', '语境赞赏细致检查和具体说明，因此 careful/carefully 是正面“仔细”，不是 careless/carelessly。第三句的 A 限定单数可数名词，因此用 explanation；不是只凭 detailed 判断单复数。'),
            ], 'The team prepared for a careful inspection. The inspector checked every joint carefully. A detailed explanation helped us repair the frame.\n三空依次为 careful、carefully、explanation；它们分别作名词修饰语、动作方式状语和主语中心。', '遇到同一词族连续出现，也要逐空重做结构分析；“前面有介词”“旁边是名词”只是局部位置，整块短语的中心才决定需要什么。'),
            example('同是形容词，否定意义仍需语境支持', '原创场景：两次读数同一条件下相差很大，因此结果“不可靠”；新的检查步骤提高了“可靠性”；小组又收到三条“建议”。用 rely 的词族及 suggest 的派生形式补全：The results were ___. The new checks improved their ___. We received three useful ___.', [
                ('先从事实确定极性', '相同条件下读数差异很大，题目要求“不可靠”，were 后用形容词 unreliable。reliable 的词性虽对，却与明确要求的意义相反；不能只凭有 be 就停止分析。'),
                ('建立词族而非随手加前缀', 'rely 对应形容词 reliable，否定形容词为 unreliable。这里不按 r 开头自动造 irreliable；ir- 是部分词的习惯形式，不统治所有 r 开头单词。'),
                ('把性质改成可被提高的内容', 'improved 后的 their ... 作宾语，需要名词 reliability，表示可靠性。-able 到 -ability 的派生伴随拼写变化，不写 reliablety。'),
                ('派生名词后再处理计数', 'suggest 对应 suggestion；three 已说明三个可数建议，所以最后用 suggestions。useful 修饰名词，不使复数要求消失，也不把 suggest 改成 suggesting 来代替。'),
            ], 'The results were unreliable. The new checks improved their reliability. We received three useful suggestions.\n三空依次为 unreliable、reliability、suggestions：先确定职能与正负意义，再核对真实词族、拼写和数。', '若题目改为“结果稳定，可重复”，第一空应回到 reliable；若改为 one useful ...，最后用 suggestion。答案随句意与数量变化，而非只随括号给词变化。'),
        ],
        [contrast('a friendly assistant：friendly 是形容词', 'The assistant spoke politely.：politely 是副词', '以 -ly 结尾不是判定副词的充分条件，要看词汇用法与句中位置。'), contrast('She is responsible for the records.：形容词表语', 'She takes responsibility for the records.：名词宾语', '近似意思可以进入不同句法结构，不能把词形直接搬用。')],
        ['不要按首字母自动选择 un-/in-/im-/ir-/dis-；核对实际词族。', '不要把介词后的整块名词短语误缩成“空格一定是名词”，也不要把所有 -ly 词都判成副词。', '构词完成后还要核对正负含义、拼写、可数性、单复数及固定搭配。'],
        ['先圈完整短语和谓语，给空格确定职能。', '再用上下文决定所需词义、肯定或否定。', '最后查真实派生形式，补足数或比较变化，并把整句读通。'],
    ),
}


GRAMMAR_COMPLETE_SOURCES = [
    {
        'title': 'Cambridge English Grammar Today · Conjunctions',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/conjunctions',
        'scope': 'GRAM-0003：并列层级、配对连接、连接副词与从属连词的区别；情境与步骤原创。',
    },
    {
        'title': 'Cambridge English Grammar Today · Conditionals: other expressions (unless, should, as long as)',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/conditionals-other-',
        'scope': 'GRAM-0003、0015：or 的否则意义、should 与 were to 的假设语气；不把未来假设当已知反事实。',
    },
    {
        'title': "British Council · Future forms: 'will', 'be going to' and present continuous",
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/future-forms-will-be-going-present-continuous?page=1',
        'scope': 'GRAM-0009：临时决定、既有意图与已安排事件的常见表达，保留语境中的重叠可能。',
    },
    {
        'title': 'Cambridge English Grammar Today · Future continuous (I will be working)',
        'url': 'https://dictionary.cambridge.org/uk/grammar/british-grammar/future-continuous',
        'scope': 'GRAM-0009：will be doing 的完整形式与未来时间点的进行视角。',
    },
    {
        'title': 'Cambridge English Grammar Today · As, when or while?',
        'url': 'https://dictionary.cambridge.org/us/grammar/british-grammar/when-or-while',
        'scope': 'GRAM-0010、0403：同时关系不强制统一进行体；when/while 后的缩减结构与省略边界。',
    },
    {
        'title': 'British Council · Perfect aspect',
        'url': 'https://learnenglish.britishcouncil.org/comment/170398',
        'scope': 'GRAM-0010、0012、0014：完成视角相对现在、过去或将来的参照点；should have 的回看用法。',
    },
    {
        'title': 'British Council · Passives',
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/passives?page=1',
        'scope': 'GRAM-0012：受事焦点，完成被动与进行被动的完整助动词链。',
    },
    {
        'title': "British Council · Modals with 'have', LearnEnglish Team usage discussion",
        'url': 'https://learnenglish.britishcouncil.org/comment/177880',
        'scope': 'GRAM-0012、0014：情态后完成形式；团队解释 should have arrived 可以表示未核实的期待，不必表示责备。',
    },
    {
        'title': 'British Council · Modals: deductions about the past, LearnEnglish Team usage discussion',
        'url': 'https://learnenglish.britishcouncil.org/comment/189888',
        'scope': 'GRAM-0014：过去推断；团队说明 must not/mustn’t 的推断读法有方言差异，不据基础教学惯例作绝对禁令。',
    },
    {
        'title': 'Cambridge English Grammar Today · Should',
        'url': 'https://dictionary.cambridge.org/us/grammar/british-grammar/should',
        'scope': 'GRAM-0014、0015：期待、建议、过去遗憾与条件用法须按意义区分。',
    },
    {
        'title': 'British Council · Conditionals: third and mixed',
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/conditionals-third-mixed',
        'scope': 'GRAM-0015：过去条件与过去/现在结果分别定位；不把所有 had done 条件强制配为过去结果。',
    },
    {
        'title': 'Cambridge English Grammar Today · Conditionals and wishes',
        'url': 'https://dictionary.cambridge.org/us/grammar/british-grammar/conditionals-and-wishes',
        'scope': 'GRAM-0015：条件包含想象、不确定、可能与不可能情况，不能都说成与已知事实相反。',
    },
    {
        'title': 'Cambridge English Grammar Today · Whether',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/whether',
        'scope': 'GRAM-0204：间接是否问题、whether to、or not 的位置及让步条件意义。',
    },
    {
        'title': "Oxford Advanced Learner’s Dictionary · Whether",
        'url': 'https://www.oxfordlearnersdictionaries.com/definition/english/whether',
        'scope': 'GRAM-0204：if/whether 在转述是否问题中的共同用法；whether 的较正式结构选择。',
    },
    {
        'title': 'Cambridge English Grammar Today · Although or though?',
        'url': 'https://dictionary.cambridge.org/uk/grammar/british-grammar/although-or-though',
        'scope': 'GRAM-0206、0403：让步、句末 though 与缩减从句；不同结构不凭中文近义互换。',
    },
    {
        'title': 'Cambridge English Grammar Today · As, because or since?',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/as-because-or-',
        'scope': 'GRAM-0206：原因焦点与背景原因，保留 because/as/since 的实际用法重叠。',
    },
    {
        'title': 'Cambridge English Grammar Today · Because, because of and cos, cos of',
        'url': 'https://dictionary.cambridge.org/us/grammar/british-grammar/because-because-of-',
        'scope': 'GRAM-0206：because 从句与 because of 名词短语的改写边界。',
    },
    {
        'title': 'Cambridge English Grammar Today · Comparative and superlative adjectives',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/comparative-and-',
        'scope': 'GRAM-0303：比较端与范围内极值的区别；容量、长度和面积数值以及推导均为原创。',
    },
    {
        'title': "Cambridge Learner’s Dictionary · As",
        'url': 'https://dictionary.cambridge.org/dictionary/learner-english/as',
        'scope': 'GRAM-0303：as...as 与倍数修饰；总体比和增加量按原创数据分别计算。',
    },
    {
        'title': 'British Council · Inversion after negative adverbials',
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/c1/inversion-after-negative-adverbials',
        'scope': 'GRAM-0401：否定/限制状语前置、助动词位置、only 从句边界；no sooner 等并非所有语境只能过去完成。',
    },
    {
        'title': 'Cambridge English Grammar Today · Cleft sentences (It was in June we got married.)',
        'url': 'https://dictionary.cambridge.org/uk/grammar/british-grammar/cleft-sentences-it-was-in-',
        'scope': 'GRAM-0402：焦点与已知内容的分工；还原时需恢复焦点的句中位置。',
    },
    {
        'title': 'Cambridge English Grammar Today · It',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/it%7C',
        'scope': 'GRAM-0402：形式主语 it 与 cleft 中 it 的区别；原创反例说明单纯删词不是充分判据。',
    },
    {
        'title': 'Cambridge English Grammar Today · Ellipsis',
        'url': 'https://dictionary.cambridge.org/de/grammatik/british-grammar/ellipsis',
        'scope': 'GRAM-0403：省略依赖具体结构、语境与可恢复内容，不泛化为任意删去重复成分。',
    },
    {
        'title': 'British Council · Participle clauses, including LearnEnglish Team usage discussion',
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/c1/participle-clauses',
        'scope': 'GRAM-0403：主动与被动背景、with 结构；团队答复确认分词结构可带显式独立主体，不能一律判成悬垂。',
    },
    {
        'title': 'Geoffrey K. Pullum · Non-Finite Clauses',
        'url': 'https://pullum.ppls.ed.ac.uk/grammar/nonfiniteclauses.html',
        'scope': 'GRAM-0403：非限定附加语的主体解释与悬垂边界；具体教学场景原创。',
    },
    {
        'title': 'Cambridge English Grammar Today · Word formation',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/word-formation_2',
        'scope': 'GRAM-0501：派生、前后缀与不改拼写的词类转换；仅服务完整句子分析。',
    },
    {
        'title': 'Cambridge English Grammar Today · Prefixes',
        'url': 'https://dictionary.cambridge.org/us/grammar/british-grammar/prefixes',
        'scope': 'GRAM-0501：前缀可以表否定、相反、重复等意义；词形须核对词汇习惯，不能仅由首字母拼装。',
    },
]
