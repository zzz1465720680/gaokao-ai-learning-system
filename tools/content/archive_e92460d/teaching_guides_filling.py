"""Original explain-first guides for ten filling lessons and two cloze lessons.

All passages, questions and worked reasoning are original teaching examples,
not official examination items or independent assessments. Primary references
support grammar distinctions, not claims about test frequencies or outcomes.
Every guide explicitly retains human_reviewed=False via the shared helper.
"""

from .teaching_guides import concept, example, contrast, guide


FILLING_GUIDES = {
    'FILL-0002': guide(
        '动词填空先问“这句话从哪个时间点看这件事”。过去发生过、过去正在做、过去之前已经做，是三种不同的叙述视角，不能只找一个时间词就结束判断。',
        [
            concept('先确定空处承担哪个分句的谓语', 'The artist who lives upstairs painted the sign. 中 lives 属于介绍画家的从句，painted 属于主句。空格若在不同分句，时间依据也可能不同；主句过去时不要求所有从句一律过去时。'),
            concept('把事件与观察点放到同一条线上', '一般过去时把事件放在结束的过去时间内；过去进行时观察过去某时正在展开的活动；过去完成时从过去参照点回看更早的情况。先说出“当时正在”还是“到当时已经”，再组词形。'),
            concept('完成时的参照点要找准', '现在完成时从现在回看，过去完成时从过去回看。since 可以引出起点，但从句中的起点事件通常用一般过去时；时间状语的影响范围不能越过分句边界机械扩大。'),
            concept('有时两种形式都合法，但表达视角不同', '持续居住可写 has lived 或 has been living，后者更突出延续过程；某些事件在上下文顺序已清楚时也不强制过去完成时。教学示范应解释选择，语境不够时不制造唯一答案。'),
        ],
        [
            example('不是一看到 yesterday 就填一般过去时', '原创情境：Yesterday, Eva began drawing a town map at 7:45 and finished at 8:30. At 8:00, she ___ (draw) the map when her neighbour arrived.\n要表达邻居到达那个时刻她“正在画”，补全并解释。', [
                ('先还原事件', '画地图从 7:45 持续到 8:30；邻居在 8:00 到达。到达落在画图过程里面，不是画图开始之前或结束之后。'),
                ('找空处的工作', 'she 后的空格是主句谓语；when her neighbour arrived 是时间从句，自有过去时谓语 arrived。'),
                ('选择观察方式', '题意把镜头停在 8:00 的进行过程，选择过去进行时。yesterday 只确定过去范围，没有要求一般过去时。'),
                ('写完整形式并作对比', 'she 配 was，draw 变 drawing，合为 was drawing。drew 把画图作为一个过去事件来陈述，不能同样清楚地呈现这里指定的“当时正在”。'),
            ], 'Yesterday, Eva began drawing a town map at 7:45 and finished at 8:30. At 8:00, she was drawing the map when her neighbour arrived.\n答案：was drawing；邻居到达时，画图过程正在进行。', '把开始、观察、结束三个时点画出来；再分别给主句和时间从句配谓语，别让一个时间词包办所有选择。'),
            example('同一句里的 since 为什么不让两个动词都用完成时？', '原创情境：Luca moved to this village in 2022 and still lives here. He ___ (live) here since he ___ (move) here in 2022.\n保留“至今仍住在这里”的意思，说明可接受的形式。', [
                ('确定主句时间范围', 'still lives here 明确居住延续到现在。主句谈的是从 2022 到现在的持续情况，不是已经结束的一段过去经历。'),
                ('区分起点与延续', 'since 后说搬来这件起点事件，in 2022 把它放在过去；主句 live 描述从起点以后持续的居住。'),
                ('分别组成谓语', 'He 为第三人称单数，主句可以用 has lived；要突出一直居住的过程，也可用 has been living。move 的一般过去式为 moved。'),
                ('检查合法替代与不合题意的形式', '两种主句形式都符合给定事实；had lived 把参照点移到过去，缺少这种过去锚点。仅用 lived 容易把居住写成过去阶段，不能表达本题指定的至今延续。'),
            ], 'He has lived here since he moved here in 2022.\n也可写：He has been living here since he moved here in 2022.\n第一空 has lived / has been living；第二空 moved。', '遇到 since，把“什么事情发生作为起点”和“什么状态延续到现在”拆开说明；不要把“同句时态一致”误当成全部用相同形式。'),
        ],
        [contrast('At eight she was drawing.：看八点时的过程', 'She drew a map yesterday.：讲昨天发生的事件', '时态形式同时表达时间与观察方式。'), contrast('has lived / has been living：从现在回看延续', 'had lived：从过去的某点回看', '完成时要有对应的参照点，不能只凭“更早发生”选 had。')],
        ['先判谓语位置，不能给作修饰语的动词直接套时态。', 'since、when、by 等词是语境证据，不是跨分句生效的答案按钮。', '可接受的两种形式要说明视角差异，不把其中一种无理由判错。'],
        ['分句边界 → 时间参照点 → 事件/过程/回看 → 完整谓语。', '回读时说明每个时间词修饰什么，以及动作是否延续到参照点。'],
    ),

    'FILL-0003': guide(
        '语态要说明“主语和动作是什么关系”，不能把“物作主语”直接翻译成被动。先检查这个动词在此处能怎样用，再把时态与被动的助动词拼完整。',
        [
            concept('用主动句验证被动关系', 'The crew repaired the roof. 中 crew 是修理者，roof 是被修理的对象。要以 roof 为主语报道这次修理，可以写 The roof was repaired。被动不要求总把动作发出者写出来。'),
            concept('空格可能缺一整条助动词链', '一般过去被动 was/were repaired，完成被动 has/have been repaired，进行被动 is/are being repaired。若题干已经给出 has，就只补后面缺的部分；若整个谓语都空着，就要补完整。'),
            concept('动词用法比主语是不是人更重要', 'The temperature rose. 中温度不是人，rise 仍用主动。open、change 等动词有及物与不及物用法，The shop opened 可以描述开业，The shop was opened 可以突出使其开业的动作；仅凭 shop 不能排除前者。'),
            concept('最后仍要核对时间和主谓一致', '被动解决受事视角，不会自动决定过去还是现在、单数还是复数。The panels were replaced 与 The panel was replaced 的助动词不同，都是由真正主语和时间关系决定。'),
        ],
        [
            example('记录一次已经完成的屋顶修理', '原创情境：Last Tuesday, a repair crew fixed the leaking roof. The roof ___ (repair) by the crew that afternoon, and the room stayed dry during the next shower.\n按本例指定的一般过去时被动语态，把修理结果说完整。', [
                ('锁定同一个动作', '前句的 fixed 与后句的 repair 都指同一队工人对漏水屋顶的修理；屋顶不是执行修理的人。'),
                ('验证受事结构', '可以还原为 The crew repaired the roof。现在 the roof 放到主语位置，by the crew 仍说明修理者，需要被动结构。'),
                ('核对时间和数', 'that afternoon 回指 last Tuesday 的下午，是结束的过去时间；roof 是单数，因此过去时 be 用 was。'),
                ('合成并检查遗漏', 'repair 的过去分词是 repaired，完整空格填 was repaired。只填 repaired 会把受事主语写成主动修理者；was repairing 则表示屋顶正在修理某物，关系错误。'),
            ], 'The roof was repaired by the crew that afternoon, and the room stayed dry during the next shower.\n答案：was repaired；那天下午工人修好了屋顶，随后下雨时房间保持干燥。', '先还原“谁修了什么”，再以受事为主语改写；这一检验也适用于 replaced、delivered、designed 等具体动作。'),
            example('为什么 opened 和 was opened 都能说通？', '原创情境：Our community had waited for a reading room for years. The new room ___ (open) to the public last Friday. It now welcomes visitors every afternoon.\n题目没有限定主动或被动，分析 open 的可接受形式。', [
                ('确定事件和时间', '阅读室上周五开始对公众开放，现在每天下午接待访客。last Friday 为开馆事件提供过去时间。'),
                ('检查 open 的两种结构', 'open 可不带宾语，表示场所开始营业或开放；也可带宾语，表示某人使场所开放。因此 room 并不自动要求被动。'),
                ('分别写出两种视角', 'opened 用一般过去主动形式，报道开始开放；was opened 用一般过去被动形式，把房间作为开放动作的承受对象。两者都符合这里的事实。'),
                ('检验哪些信息并不存在', '后文没有指定仪式、负责人或主动改被动要求，因此不能凭空制造必须被动的条件。is opened 把这次上周五事件改成现在，不能替代本题的过去叙述。'),
            ], 'The new room opened to the public last Friday.\n或：The new room was opened to the public last Friday.\n两者都可接受；前者描述开始开放，后者采用被动视角。', '当答案似乎由“物作主语”推出时，停下来查该动词是否也有不及物用法；不要把一个通顺主动句强改成被动。'),
        ],
        [contrast('The team changed the plan. / The plan was changed.：可作主动被动对应', 'The weather changed.：change 在此不带宾语', '同一个动词可以因用法不同而采用不同结构。'), contrast('has repaired：主语完成了修理', 'has been repaired：主语已被修理', '完成与被动是两层信息，been 不能漏写。')],
        ['rise、arrive 等当前不及物用法不按“物作主语”造被动。', '若题干已经给出助动词，不要重复填；若没有给，不能只写过去分词。', '语境允许 opened / was opened 时应承认两种答案。'],
        ['动词用法 → 主语与动作关系 → 时间与数 → 完整助动词链。', '用普通主动句检验关系，再回到题干核对空格边界。'],
    ),

    'FILL-0004': guide(
        '非谓语填空最先要排除的误区是“句中已有动词，所以这个空必填 doing”。连接词可以引出另一个分句或并列谓语；只有先读懂位置，形式选择才有依据。',
        [
            concept('按分句和连接关系划分位置', 'Nina packed the tools and checked the list. 中 packed、checked 是 and 连接的并列谓语。The tools packed in the box are ready. 中 packed in the box 修饰 tools，are 才是主句谓语。数全句动词数量不能代替分析。'),
            concept('非谓语先看工作，再看外形', 'to do 可表达目的或由动词搭配要求；-ing 可作主语、补足内容或修饰语；过去分词可表示被动修饰等。不是“主动就是 doing、过去就是 done、以后就是 to do”。'),
            concept('动作由谁做，是关键检验', 'Opening the lid, the technician checked the wires. 是技术员开盖；The lid opened by the technician ... 是盖子被打开。修饰对象与动作的关系不同，形式不同。'),
            concept('形式不只三种，还要检查语态和先后', 'to be repaired、being repaired、having checked 都是合法非谓语形式。先前主动完成可用 having done，不能仅因“做完了”就写过去分词；有时先后关系已清楚，简单 -ing 也能成立。'),
        ],
        [
            example('同一个段落，一个空要谓语，一个空表目的', '原创情境：Before the field trip yesterday, Nora packed the instruments and ___ (check) the battery labels. She placed each instrument in a padded case ___ (protect) it during the journey.\n后一空明确表达“为了保护”，补全两句。', [
                ('先分清两个句子的骨架', '第一句 Nora 作主语，packed 后的 and 连接另一个动作；第二句 She placed ... 已有完整主谓宾，末尾解释放入软垫箱的目的。'),
                ('确定第一个空仍是谓语', 'checked 与 packed 并列，时间同为 yesterday，应该用一般过去式 checked。不能因前面出现 packed 就排除谓语。'),
                ('确定第二空的功能与主体', '放进箱子是为了保护设备，执行放置和保护安排的是 Nora；目的表达采用 to protect，it 指 each instrument。'),
                ('代回比较形式带来的意义', 'Nora packed ... and checked ... 连接完整动作。protecting 可在别的表达中强调伴随效果，但本题指定说明目的，to protect 直接传达意图。'),
            ], 'Before the field trip yesterday, Nora packed the instruments and checked the battery labels. She placed each instrument in a padded case to protect it during the journey.\n答案：checked；to protect。', '先给每个空写“并列动作”或“做这件事的目的”等功能说明，再决定要不要用非谓语。'),
            example('同样是过去事件，为什么一个 reviewing、一个 written？', '原创情境：Yesterday, after ___ (review) the route with his team, Amir emailed the final plan. The instructions ___ (write) on the first page explained where to meet.\n第一空保留 after 后省略主语的结构，第二空修饰 instructions。', [
                ('锁定已有谓语和修饰范围', '第一句 emailed 是主句谓语，after 后这段说明之前的活动；第二句 explained 是主句谓语，空格连同 on the first page 说明哪份 instructions。'),
                ('判断第一空由谁执行', 'Amir 和团队一起审查路线，after 后省略的动作主体与主句 Amir 对应；after 后采用 -ing 结构，可写 reviewing。'),
                ('判断第二空的主动被动', 'instructions 是被写在第一页上的内容，不是书写者；后置修饰用 written，相当于 which were written on the first page。'),
                ('复核先后与合法扩展', 'after 已清楚表示审查先于发邮件，reviewing 足够；after having reviewed 也合语法，但更突出已完成。不能因两个动作都在昨天就把第一空写成 reviewed。'),
            ], 'Yesterday, after reviewing the route with his team, Amir emailed the final plan. The instructions written on the first page explained where to meet.\n答案：reviewing（也可用 having reviewed）；written。', '过去时间由主句叙述提供；非谓语的选择仍由职能、主体关系和连接结构决定。'),
        ],
        [contrast('She packed and checked the tools.：连接两个谓语', 'The tools checked yesterday are ready.：checked 修饰 tools', 'and 与从句边界会改变谓语位置，不能全句只允许一个谓语。'), contrast('after reviewing：主动审查，after 给先后', 'instructions written ...：说明指令被写下', 'doing 与 done 不是现在和过去的简单对照。')],
        ['不能用“句中已有谓语”直接排除并列或从句里的谓语。', '分词状语要能合理对应主体；不要让物品替人完成审查、阅读等动作。', 'to be done、having done 等也可能是完整答案，不能把选择限制为三个单词外形。'],
        ['连接与分句 → 位置职能 → 动作主体 → 语态与先后 → 形式。', '比较候选形式时说明句意如何变化，而不只背词尾口诀。'],
    ),

    'FILL-0005': guide(
        '词性转换是在给句子找合适的零件：空处是在给事物命名、描述性质，还是说明动作怎样完成？先回答这个问题，再决定是否加后缀。',
        [
            concept('看整块结构，而不只看前一个词', 'the ___ of the record 通常需要名词作中心；a ___ record 中空处常作修饰语；record the result ___ 中空处可能说明记录方式。冠词后也可以先有形容词，因此不能说“冠词后立刻填名词”。'),
            concept('形容词与副词要看它们说明谁', 'The reading remained accurate. 中 accurate 说明 reading 的性质；The assistant measured accurately. 中 accurately 说明测量方式。不是“动词后一定副词”：remain、seem 等系动词可接形容词表语。'),
            concept('派生词还要满足句意', 'careful 与 careless 都是形容词，但意义不同；success、successful、successfully 的职能不同。确定词性后仍要看肯定、否定、程度与实际语境，不靠后缀长度猜答案。'),
            concept('形式要单独核验', '并非所有副词都以 -ly 结尾，fast、hard 也可作副词；friendly 通常是形容词。名词还可能有数的变化，比较关系也可能要求比较级，不能把词性转换和其他信息完全隔开。'),
        ],
        [
            example('accuracy、accurate、accurately 为什么不能换位置？', '原创情境：The science club checked each measurement twice. The ___ (accurate) of the measurements mattered because a small error could change the result. The students therefore measured each length ___ (accurate).\n补全并说明每个空修饰或指称什么。', [
                ('读出表达内容', '第一空讨论测量的准确程度这一性质本身；第二空描述学生怎样测量长度。两处相关，但句中工作不同。'),
                ('确定第一空的中心位置', 'The ___ of the measurements 整块作主语，of 后给出所属对象；空处需要名词 accuracy，构成“测量的准确性”。'),
                ('确定第二空的修饰对象', 'measured each length 已有动词和宾语，末尾补充测量方式，所以需要副词 accurately。'),
                ('检查拼写与完整回读', 'accurate 变名词不是机械地加 -ness，而是 accuracy；变副词为 accurately。accurate 放在第一处不能充当本句名词中心，放在第二处也不能承担指定的方式意义。'),
            ], 'The accuracy of the measurements mattered because a small error could change the result. The students therefore measured each length accurately.\n答案：accuracy；accurately。', '先圈出空格所属的整块结构，再标“名词中心”或“修饰 measured”；词缀是最后一步。'),
            example('动词后为什么有时填 helpful，有时填 helpfully？', '原创情境：At the visitor desk, two volunteers answered our questions. Their advice was ___ (help), so we found the right entrance. They also ___ (help) drew the route on our map instead of merely pointing outside.\n保留“建议有帮助、志愿者乐意帮忙画路线”的意思。', [
                ('用后文确定正面含义', '建议让我们找到正确入口，画路线又提供具体帮助，因此不是 unhelpful 或 helpless 这些不同意思。'),
                ('辨认第一句系表结构', 'Their advice 是主语，was 后评价建议的性质，应填形容词 helpful。was 本身是动词，不意味着它后面必须用副词。'),
                ('辨认第二句修饰范围', 'They drew the route 已构成主要动作，空格位于 also 与 drew 之间，描述他们以提供帮助的方式行动，用 helpfully。'),
                ('对比形容词与副词', 'Their advice was helpful 把性质归给 advice；They helpfully drew ... 对行为作说明。若改为 They were helpful，就要补出 were 并改变句子骨架，不能只换空内词形。'),
            ], 'Their advice was helpful, so we found the right entrance. They also helpfully drew the route on our map instead of merely pointing outside.\n答案：helpful；helpfully。', '对“动词后”继续追问：这个动词是在连接主语与性质，还是在叙述一个需要说明方式的动作？'),
        ],
        [contrast('The answer seems clear.：clear 描述答案', 'She explained the answer clearly.：clearly 说明解释方式', '词性由功能决定，不能只数它离动词多近。'), contrast('a careful check：形容词后仍有名词中心', 'the accuracy of a check：名词自身作中心', '看见 a/the 不能直接认定紧接的空一定是名词。')],
        ['冠词后、介词后不等于紧接位置只能填名词，要看整个短语。', '加 -ly 不保证得到需要的副词，也不能忽略拼写变化。', '词性正确还要检查意思、可数性、比较关系与搭配。'],
        ['确定空格所在的结构 → 找中心或修饰对象 → 判断意义 → 写词形。', '答案回句后，要能解释“它在说明谁或什么”。'],
    ),
    'FILL-0006': guide(
        '比较级和最高级不是先数场景里出现了几个人。先确定正在比较什么：两个对象或两种状态之间的差别，还是在一个明确范围内找最突出的一项。',
        [
            concept('比较关系比总人数更重要', '全班有四十人，仍可说 Mina is taller than Leo，因为本句在比较两人；也可说 Mina is taller than most classmates。最高级用于把某项放到范围内考察其最高或最低程度，不能因背景出现三个对象就强制最高级。'),
            concept('先判形容词还是副词，再判等级', 'The path is narrow 用形容词说明路径；walk carefully 用副词说明行走方式。比较时分别可用 narrower、more carefully，不能看到 more 就忘记被修饰的对象。'),
            concept('than、as 和 the 要连同结构读', 'than 常引出比较对象，as ... as 中通常用原级；the 也能出现在 the shorter of two paths 和 the more ... the less ... 中，并不只提示最高级。my best result 已有 my，不再添 the。'),
            concept('用具体事实验证等级和程度', '90 秒比 120 秒更快，才能支持 faster；两个尺寸一样可用 as wide as。much、a little 等表示差别大小，不替代比较级本身；写 more easier 会重复标记比较。'),
        ],
        [
            example('四条路线也可以先比较其中两条', '原创情境：A walking club mapped four routes. Route A is 6 km long, B is 4 km, C is 3 km and D is 5 km. Route B is ___ (short) than Route A, while Route C is the ___ (short) of all four.\n用距离说明两个空为什么形式不同。', [
                ('先明确比较维度', '这里比较路线长度，数字单位都是 km，可以直接对照；不是比较风景好坏或步行难度。'),
                ('划定第一空的对象', 'Route B 与 Route A 两项对照，4 小于 6，所以 B 更短，short 变比较级 shorter。背景总共有四条路线不改变这处关系。'),
                ('划定第二空的范围', 'of all four 要在四条路线内判断，C 的 3 km 比其余三项都短，因此用最高级 shortest。'),
                ('检查句法与重复标记', '两个空都在 is 后说明路线长度，用形容词。the 已给出，第二空只写 shortest；不写 more shorter，也不因第一个空没有 the 而否定比较级。'),
            ], 'Route B is shorter than Route A, while Route C is the shortest of all four.\n答案：shorter；shortest。B 比 A 短，C 在四条中最短。', '为每个空各自画比较范围，别让同段出现的总人数或物品数代替这一步。'),
            example('同一位朗读者也能形成比较', '原创情境：In her first recording, Ada rushed and several words were unclear. In the second, she slowed down and checked every ending. She read more ___ (careful) than before, and the second recording was much ___ (clear) than the first.\n两个空都含比较意思，但词性是否相同？', [
                ('读出前后变化', '第二次放慢并检查词尾，支持朗读更加仔细、录音更加清楚。比较的是同一个人两次表现，不需要换成两位人物。'),
                ('确定第一空的修饰对象', 'read 是朗读动作，空处说明动作方式，需副词 carefully；比较标记 more 已在题干中，所以不重复填 more。'),
                ('确定第二空的功能', 'recording was ... 用表语描述录音的清晰程度，需形容词比较级 clearer，much 表示差别较大。'),
                ('代回核对完整结构', 'more carefully than before 与 much clearer than the first 分别完整。more careful 会把动作修饰写成形容词；much clear 缺少本题需要的比较形式。'),
            ], 'She read more carefully than before, and the second recording was much clearer than the first.\n两空依次为 carefully、clearer；第一处完整比较形式是 more carefully。', '先检查空外是否已有 more、the 等词，再填写缺失部分；同时用“说明动作”或“说明事物性质”决定词性。'),
        ],
        [contrast('the narrower of the two gates：两者中较窄的', 'the narrowest gate in the building：范围内最窄的', 'the 不单独决定比较级或最高级。'), contrast('as carefully as before：与以前同样仔细', 'more carefully than before：比以前更仔细', '先确定相等还是有差别，再选比较结构。')],
        ['不要把“三者以上必须最高级”当成规则，实际比较范围才是依据。', 'than、the、much 都不能脱离完整句意机械识别。', '不要把 more 与 -er 重复，也不要漏看题干已给的 more。'],
        ['比较维度 → 对象和范围 → 形容词/副词 → 原级/比较级/最高级。', '带着数字或情境回读，检查比较方向是否成立。'],
    ),

    'FILL-0007': guide(
        '名词形式有两个不同问题：“有几个？”和“是谁的？”先把数量与所属关系分别读清楚，再决定复数和撇号的位置。',
        [
            concept('先确认当前意义能不能数', '三个盒子是 three boxes；几条建议通常说 some advice 或 pieces of advice。不能把中文能说“几条”直接变成英语名词复数。某些名词因意义不同可数性会变，必须看当前用法。'),
            concept('名词前的限定和数量一起核对', '可数单数作普通名词短语中心时通常需要限定词，但限定词不只 a/the，还可以是 my、this、each。three children 要不规则复数；a box of pencils 的中心仍是 box，不能被后面的 pencils 带偏。'),
            concept('复数不等于所有格', 'teachers 表示多位老师，teachers’ 表示这些老师的；teacher’s 表示一位老师的。若是不以 s 结尾的不规则复数，如 children，所属形式是 children’s。先决定人数，再放撇号。'),
            concept('名词也可以直接修饰名词', 'a school bus 中 school 说明用途或类别，并非“学校拥有的公交车”；不能看到后面还有名词就自动加所有格。需要先确认表达的是所属、用途、材料还是种类。'),
        ],
        [
            example('数的是盒子、孩子，还是建议？', '原创情境：At the craft workshop, three ___ (box) of paper were placed on the table. Six ___ (child) shared the materials. Before they started, the teacher gave them some ___ (advice) about using scissors.\n补全并说明为什么三处不能统一加 s。', [
                ('确定每处在数什么', 'three 限定盒子数量；six 限定参加的孩子数量；some 修饰关于剪刀使用的建议，没有把 advice 变成可数单位。'),
                ('处理规则复数', 'box 是可数名词，three 要复数；以 x 结尾在这里加 -es，得到 boxes。of paper 说明盒子中的材料。'),
                ('处理不规则与不可数', 'child 的复数是 children，不是 childs；advice 在本句是不可数名词，保留 advice，不能写 advices。'),
                ('回读数量和谓语', 'three boxes 作第一句主语，后面的 were 与复数一致；如果要强调三条建议，可另写 three pieces of advice，不能只改 advice 的词尾。'),
            ], 'At the craft workshop, three boxes of paper were placed on the table. Six children shared the materials. Before they started, the teacher gave them some advice about using scissors.\n答案：boxes；children；advice。', '遇到数量词时先标出被数的名词中心；不可数内容需要计量单位时，把整个表达改完整。'),
            example('一位老师的、两位老师的、几个孩子的', '原创情境：One teacher, Ms Gao, brought a bag; two other teachers brought coats. The ___ (teacher) bag was blue, and the two ___ (teacher) coats were grey. All six children left their hats on a bench; the ___ (child) hats stayed there until lunch.\n三个空都明确表示前文相应人物的物品。', [
                ('为每件物品找到主人', '蓝色包属于一位 Ms Gao；灰色外套属于另两位老师；帽子属于六个孩子。主人数量由前文确定，不能凭物品的单复数猜。'),
                ('写单数主人的所属形式', '一位老师用 teacher，表示她的包在后面加 ’s，成为 teacher’s bag。'),
                ('写规则复数主人的所属形式', '两位老师先形成 teachers，再在复数 s 后加撇号，得到 teachers’ coats；不是 two teacher’s coats。'),
                ('处理不规则复数并核验关系', '六个孩子用 children，词尾没有 s，所属加 ’s 得 children’s hats。所有格表达主人关系，帽子本身复数另由 hats 表达。'),
            ], 'The teacher’s bag was blue, and the two teachers’ coats were grey. The children’s hats stayed there until lunch.\n答案：teacher’s；teachers’；children’s。', '先写“谁拥有”并确认一个还是多个，再写所属符号；不要由 bag/coats/hats 的数量反推主人数量。'),
        ],
        [contrast('the teachers：这些老师', 'the teachers’ coats：这些老师的外套', '一个表示人群，一个表示所属。'), contrast('a shoe shop：鞋店，shoe 表类别', 'the owner’s shop：店主的店，owner’s 表所属', '名词相邻不自动意味着所有格。')],
        ['普通复数不用撇号；所有格先判主人的数，再处理词尾。', '单数名词不一定加冠词，my、this、each 也可承担限定。', 'children、advice 等不能机械按规则加 -s。'],
        ['当前词义与可数性 → 数量 → 是否所属 → 正确词形。', '把空格放回完整名词短语，再检查谓语或上下文指代。'],
    ),

    'FILL-0008': guide(
        '冠词是在帮读者识别一个名词指什么。先看读者能否知道是哪一个，再检查名词可数性与发音；“首次 a、再次 the”只是常见情形，不能替代这三个判断。',
        [
            concept('先检查名词短语是否已有确定方式', 'a student、the student、our student 都可限定可数单数 student。our 前不再加 a；复数和不可数名词泛指一类时常不用冠词。填空时先看空处到底缺什么，不把所有名词前空格都认成冠词。'),
            concept('a/an 引入一个，the 指可识别的对象', '提到一个尚未确定的工具可用 a tool；双方已在看同一张桌子，即使第一次说也可用 the table。第二次出现相同名词若是在说另一个对象，仍可用 a。'),
            concept('a/an 听紧接的声音', 'a university student 的开头是辅音 /j/；an unusual instrument 的开头是元音。加入形容词后，应听形容词开头，不能只盯名词字母。'),
            concept('零冠词有意义，也有题型边界', '泛指 Water is useful. 与特指 the water in this bottle 不同。不加冠词是有依据的选择；本课标注“零冠词”便于解释，不意味着所有正式填空题都允许空着不答。'),
        ],
        [
            example('发音与回指要分成两步', '原创情境：At a community fair, I met ___ university student I had never met before. She showed me ___ unusual instrument from her collection. ___ instrument made a soft, low sound.\n前两空各引入一位新人物和一件新物品，第三空继续指刚展示的那件物品；选 a、an 或 the。', [
                ('确定前两处的数量和指向', 'student 与 instrument 都是可数单数；这里分别引入尚未向读者确定的一位学生和一件乐器，先选不定冠词这一类。'),
                ('听第一处紧接的声音', 'university 的 u 在此读 /juː/，首音是辅音 /j/，所以第一空 a，不能按字母 u 直接选 an。'),
                ('听第二处并追踪第三处', 'unusual 的首音是元音，因此第二空 an；末句 instrument 回指同一件已展示的乐器，第三空用 The。'),
                ('把三处连成一段检验', 'a student 引入人，an instrument 引入物，The instrument 继续说明该物。第三空若写 An，会像在重新引入一件乐器，不符合题中明确的回指要求。'),
            ], 'At a community fair, I met a university student I had never met before. She showed me an unusual instrument from her collection. The instrument made a soft, low sound.\n答案：a；an；The。', '先决定“一个还是可识别的那个”，再做 a/an 的发音判断；不要把两种问题混成一个首字母规则。'),
            example('第一次出现也能用 the；第二次出现也能用 a', '原创情境：Two people are beside the only window in a small room. One says, “Please close ___ window.” Later, a writer explains, “I used a pencil for the sketch, then borrowed ___ pencil from Mia because mine broke.”\n两个空分别指两人眼前共同知道的窗户，以及与第一支不同的另一支铅笔；选 a、an 或 the。', [
                ('确认窗口为何可识别', '两人就在这间小房间唯一的窗户旁，听者不需前文提过也知道要关哪一扇。首次出现 window 并不妨碍用 the。'),
                ('追踪两支铅笔的身份', '第一支属于作者且折断了，后来借的是 Mia 的另一支；第二次写 pencil 并非重复指第一支。'),
                ('选择限定与发音', '窗户用 the；借来的一支在这里作为新物品引入，用 a，pencil 起首是辅音。不能机械执行“第二次都用 the”。'),
                ('说明语境变化可能产生别的答案', '如果作者和 Mia 先前已商定借某支已知铅笔，the pencil 也可能成立；本示范明确要求引入另一支尚未确定的铅笔，因此采用 a。'),
            ], '“Please close the window.”\n“I used a pencil for the sketch, then borrowed a pencil from Mia because mine broke.”\n答案：the；a。决定因素是对象是否可识别、是否同一个，而不是名词出现次数。', '每次写 the 都补一句“读者通过什么知道是哪一个”；每次再次出现 a 都检查是否在引入新对象。'),
        ],
        [contrast('Students need information.：泛指学生与信息', 'The students need the information in this message.：特指这组人和这条消息中的信息', '复数与不可数名词也能用 the，关键是指向。'), contrast('an old map：old 的首音为元音', 'a useful map：useful 的首音为辅音 /j/', 'a/an 看紧邻声音，不只看名词开头。')],
        ['首次/再次只能提供线索，不能覆盖共同知识与更换对象等情况。', '最高级前也可能已有 my 等限定，不能一律再添 the。', '若没有足够语境区分 a/the，要说明各自所需的语境。'],
        ['可数性与数 → 已有的限定词 → 是否可识别 → a/an 的声音。', '回指检查对象身份，零冠词检查是否泛指及题目是否允许。'],
    ),

    'FILL-0009': guide(
        '介词填空先读出关系：是走到哪里、沿着哪里，还是最迟何时完成？固定搭配有帮助，但很多介词靠的是明确的空间、时间和逻辑意义。',
        [
            concept('把介词短语作为一整块读', 'across the bridge 表示穿过桥到另一边，under the bridge 表示在桥下；同一个名词可以接受不同介词，具体关系由情境决定。不要只把中文“在”对应到某个固定小词。'),
            concept('时间终点不等于同一种关系', 'finish by five 是最迟五点完成，finish before five 要早于五点；stay until five 让停留持续到五点。先看动词表示瞬间完成还是持续活动，再看时间边界。'),
            concept('搭配和后项结构都要核对', 'succeed in doing、look forward to doing 要看整体结构，其中 to 是介词；plan to do 的 to 是不定式标记。介词常接名词、宾格代词、-ing，也可以接 what happened 这样的内容，不能绝对化成“介词后不可能有从句”。'),
            concept('自然语言可能有多个合法表达', 'improve by practising 与 improve through practising 都可能表示通过练习改善；若无选项或更多限制，应解释可接受表达及意义，而不是声称只有背过的那个搭配能用。'),
        ],
        [
            example('三个时间规定，不能只看 4 p.m.', '原创通知：The upload deadline is 4 p.m.; an upload at exactly 4 p.m. is accepted. Submit the file ___ 4 p.m. A helper will remain at the desk continuously from 2 p.m. ___ 4 p.m. The door must already be closed when the clock reaches 4 p.m., so close it ___ 4 p.m.\n从 by、until、before 中选择，按通知明确规定的边界作答。', [
                ('辨认提交的完成边界', '通知明确四点整上传仍接受，因此要求是不晚于四点，用 by；before 会排除四点整，不符合给定规定。'),
                ('辨认助手的持续行为', 'remain 描述从两点一直留到四点，空处连接持续终点，应为 until，不是设置最迟到岗时刻。'),
                ('辨认关门的先后', '四点到来时门必须已经关闭，关门要在四点以前完成，因此选 before；不能误读成到四点开始关也可以。'),
                ('检查三条规则各自修饰的动作', 'by 修饰 submit 的截止，until 修饰 remain 的持续终点，before 修饰 close 的提前完成；同一个时钟数字没有让三个介词同义。'),
            ], 'Submit the file by 4 p.m. A helper will remain at the desk continuously from 2 p.m. until 4 p.m. Close it before 4 p.m.\n答案：by；until；before。', '先把规定译成“最迟完成、持续到、早于”，再选介词；未写清楚的实际截止细则不能自行补设。'),
            example('一个搭配空与一个方式空要分别检查', '原创情境：The team could not read the faded label at first. After adjusting the lamp, they succeeded ___ reading it. They improved the photograph ___ moving the lamp to one side, so the letters became clearer.\n补全两个介词空，说明可接受的替代。', [
                ('先读结果与方法', '调整灯光后团队成功读出标签；移动灯的位置是改善照片的方法。两个空不是在说时间或地点。'),
                ('检查第一处整体搭配', 'succeed in doing 是表达成功完成某事的常用结构，第一空示范 in。把 reading it 看作成功完成的一项任务时，succeed at reading it 也可成立；不能把常用搭配误说成仅有的合法形式。'),
                ('判断第二处关系', 'moving the lamp 描述改善照片的手段，by moving ... 很自然；through moving ... 也可表示通过这种方式，并非语法错误。'),
                ('代回并说明答案边界', '第一处常规用 in，也接受上述任务意义下的 at；第二处示范 by，同时接受符合方式意义的 through。without moving 会表示没有移动，却与给出的调整过程和方法说明不同。'),
            ], 'After adjusting the lamp, they succeeded in reading it. They improved the photograph by moving the lamp to one side, so the letters became clearer.\n示范答案：in；by。第一空 at、第二空 through 在这里也可接受；不能无视句意把任意介词都当答案。', '先区分动词搭配与方式、时间、地点关系，同时检查该搭配是否允许自然替代；多解时说明它们为何都满足语境。'),
        ],
        [contrast('walk across the square：穿过广场', 'walk around the square：绕着广场走', '介词表达路线，词都认识仍要靠语境选。'), contrast('look forward to meeting：to 是介词', 'plan to meet：to 引出不定式', '后接动词形式之前先认整体结构。')],
        ['空格在名词前只提供位置线索，不能证明一定填介词。', '固定搭配不能覆盖全部介词用法，也不能否定语境允许的自然替代。', 'by、before、until 的边界要配合动作类型判断。'],
        ['读出关系 → 检查搭配 → 看后项结构 → 代回完整语境。', '如果两个介词都成立，分别说明意义，不强造唯一答案。'],
    ),
    'FILL-0010': guide(
        '代词先认身份，再认位置：它代替谁，在这里作主语、宾语，还是表示谁的东西？还要留出一种可能：it 只是先占位置，并没有前文名词可以指。',
        [
            concept('所指不能只靠最近名词判断', 'The lamps arrived in a box. We tested them. 中 them 指复数 lamps，不指最近的单数 box。要同时满足全文意思、数和句法位置；如果两个对象都可能，就承认原句有歧义。'),
            concept('格与所属关系要分开', 'they 作主语、them 作宾语、their 后接名词，theirs 可独立表示“他们的”。it 的宾格仍是 it，但 its 表所属，it’s 则是 it is/it has 的缩写，不能互换。'),
            concept('反身形式要有相应的结构关系', 'Rina taught herself. 中教学者与受教者是同一人；Rina taught her. 中 her 通常指另一位女性。反身代词也可强调本人，如 Rina herself；不能认为“提到了自己”就每个位置都自动填 herself。'),
            concept('it、one 和形式位置的 it 各有任务', 'I repaired it 指修理前面同一件物品；I bought one 指买同类中的一件。It is useful to compare the labels. 中 it 是形式主语，后面的 to compare ... 说明被评价的事。先分类再回指，避免硬找最近名词。'),
        ],
        [
            example('箱子离空更近，为什么仍填 them？', '原创情境：Two lamps arrived in one box. We tested ___ before putting both lamps on the desks. Each lamp had a label showing ___ power rating.\n第一空用人称代词指这两盏灯；第二空表示每一盏灯各自的额定功率。', [
                ('先找明确指代证据', '空格前最近提到的物品是 one box，但题目要求测试两盏灯，后面的 both lamps 也支持这一对象；不能仅凭距离把空格指向包装箱。'),
                ('看第一空句中职能', 'tested 后直接接被测试对象，空处作宾语；复数人称代词宾格用 them，不用主格 they。'),
                ('看第二空数量与关系', 'Each lamp 把每盏灯分别作为单数对象，power rating 是该灯的额定功率，需要所属限定词 its。'),
                ('用展开法排除形近项', 'it’s 展开为 it is/it has，不能放进 showing it is power rating 充当原来的所属意义；their 会与本句逐个谈单数灯的表达不一致。'),
            ], 'Two lamps arrived in one box. We tested them before putting both lamps on the desks. Each lamp had a label showing its power rating.\n答案：them；its。', '先用箭头连到完整名词短语，再在空下写“宾语”或“所属”；身份与位置两条证据都对才选形式。'),
            example('herself 是自己，it 却不是某件物品', '原创情境：Rina wanted to learn simple bookbinding. No teacher was available, so she taught ___ by following an illustrated guide. After several attempts, she found ___ useful to check the folds before adding glue.\n第一空表示 Rina 自学；第二空采用 find + 形式宾语 + 评价 + to do 的结构。', [
                ('确定教与学是否同一个人', 'No teacher was available 与自学语境说明 Rina 同时是教学行动的发出者和接受者；空处是 taught 的宾语。'),
                ('选择反身形式', '主语 she 与宾语同指 Rina，采用 herself。若填 her，通常会理解为她教另一位女性，改变了故事。'),
                ('找到后句真正评价的内容', '有用的是“加胶前检查折痕”这个行动，即 to check the folds before adding glue；不是一本书或某条折痕本身。'),
                ('组成形式宾语结构', 'she found + it + useful + to check ...，it 先占宾语位置。不能因前句的主语也是 Rina 就把此处也填 herself，也不用向前把 it 强配给 guide。'),
            ], 'No teacher was available, so she taught herself by following an illustrated guide. After several attempts, she found it useful to check the folds before adding glue.\n答案：herself；it。', '每个代词单独判断职能；同一段里可以同时出现反身指代、普通回指和形式位置的 it。'),
        ],
        [contrast('My ruler broke, but I repaired it.：同一把尺子', 'My ruler broke, so I bought one.：同类的另一把', 'it 与 one 的对象身份不同，不能只按单数互换。'), contrast('She taught herself.：教自己', 'She taught her.：通常教另一位女性', '由主宾关系决定是否反身，不凭汉语里的“她”猜。')],
        ['最近名词不一定是先行对象，语义和数都要一致。', 'their/theirs、its/it’s 等要按后面是否接名词及能否展开来辨。', 'they 也可指性别未知或采用该代词的单个人，不把它永远限定为多人；物品单复数仍需具体核对。'],
        ['代词类型 → 所指或后置内容 → 句中位置 → 格、数与所属形式。', '如果没有具体指代对象，检查是否形式主语、形式宾语或天气时间等用法。'],
    ),

    'FILL-0011': guide(
        '连接词填空要同时回答两件事：这一段从句与外层是什么关系，它内部又缺什么？“缺主宾填 what，完整填 that”会把不同结构混为一谈。',
        [
            concept('先分清修饰名词与提供内容', 'the room where we met 中从句说明 room；We know that the room is empty. 中从句提供 know 的内容。都是放在后面的句子，却不是同一类工作，连接词的选择条件也不同。'),
            concept('关系词要看从句内部功能', 'the room which we booked 中 booked 缺宾语；the room where we met 中 where 提供相遇地点。先行词表示地点不意味着一律用 where，关键是从句需要一个对象还是地点关系。'),
            concept('陈述内容、疑问内容与所指事物不同', 'that 可引出陈述；whether 表示是否；what 可表示所做、所见、所建议的事情并在内部承担成分。完整性只是一个维度，还要问语境是在确认事实、询问两种可能，还是询问具体内容。'),
            concept('多解、省略与标点都要交代', '限定性定语从句里，指物作宾语可用 which/that，合适时还可省略；非限定性从句不用 that，也不能这样省略。部分内容从句的 that 可省，但“每空一词”的题目与自然表达省略不是同一个任务。'),
        ],
        [
            example('同样修饰 studio，where 与 which 为什么不同？', '原创情境：The art club hired a studio for Saturday. The studio ___ we painted together had large windows. The studio ___ we hired belonged to a local artist.\n两句都修饰 studio；每空填一个关系词，并列出合法替代。', [
                ('先划外层与内层', '第一句主干是 The studio had large windows，第二句主干是 The studio belonged to a local artist；空后从句都说明哪间工作室。'),
                ('还原第一处普通句', 'We painted together in the studio. 中 painted together 已能说明共同画画，工作室提供地点；关系词用 where，相当于 in which。'),
                ('还原第二处普通句', 'We hired the studio. 中 studio 是 hired 的宾语，从句 we hired 后缺这个对象；用 which 或 that，不用 where 代替直接宾语。'),
                ('检查题目字数与省略范围', '第一处 in which 也是合法改写，但由两词组成，不符合本题每空一词要求；第二处自然表达也可省略宾语关系词，但需要填词时接受 which/that。'),
            ], 'The studio where we painted together had large windows. The studio which we hired belonged to a local artist.\n第一空：where；第二空：which / that。\n自然改写还包括 the studio in which we painted ... 和 the studio we hired ...，但要遵守题目的填词要求。', '把先行词放回从句：如果要接在动词后作对象，考虑关系代词；如果要连同 in/at 等构成地点关系，考虑 where 或介词加关系代词。'),
            example('“事实”“是否”和“建议内容”分别怎样连接？', '原创情境：After checking the recorder, the team reached one firm conclusion: its battery was dead. We confirmed ___ the battery needed replacing. We still had to decide ___ to repair the recorder or buy another one. Please tell us ___ you recommend.\n三处分别表达已确认的事实、两个方案之间的选择、推荐的具体方案；每空填一词。', [
                ('给三处内容分类', '第一处是确认电池需要更换这一事实；第二处仍在犹豫两个方案；第三处请求对方说出推荐的方案。不是三个相同的“接一句话”。'),
                ('检查第一处内部结构', 'the battery needed replacing 已有主语和谓语内容，confirmed 后引出陈述用 that；它不替代电池或充当 replacing 的对象。'),
                ('检查第二处固定结构边界', 'whether to repair ... or buy ... 表示是否采取某方案及另一选择；不定式前用 whether，不能写 if to repair。'),
                ('检查第三处缺口与意思', 'you recommend 后缺推荐的具体内容，what 在所引出的内容中作 recommend 的宾语。who 会询问推荐哪个人，不符合本题的方案语境。'),
                ('代回并说明省略可能', 'confirmed that ... 的 that 在自然表达中可省略，但本题要求填一词，写 that；whether 与 what 各承担必需的选择或内容意义，不能全改成 that。'),
            ], 'We confirmed that the battery needed replacing. We still had to decide whether to repair the recorder or buy another one. Please tell us what you recommend.\n答案：that；whether；what。', '在检查缺不缺成分之外，给每个内容从句补一个标签：“确认的陈述”“是否的选择”“具体是什么”。'),
        ],
        [contrast('the plan that we chose：that 对应 chose 的对象', 'We know that the plan works.：that 引出完整陈述', '同一个 that 在不同从句类型中不能套同一缺口规则。'), contrast('the day when we met：相遇发生的时间', 'the day that we will always remember：remember 的对象', '时间或地点名词后的连接形式仍由从句内部功能决定。')],
        ['不把所有缺主宾的空都判为 what，也不把所有完整从句都判为 that。', '先行词是地点或时间，不能直接跳到 where/when。', '承认限定性定语从句中作宾语的 which/that 与省略边界；标点和字数要求也要检查。'],
        ['外层关系与句意 → 从句内部缺口 → 连接词功能 → 类型与题目限制。', '用还原普通句检验，再把连接后的整句读一遍。'],
    ),

    'CLOZE-0001': guide(
        '先通读完形，是为了知道谁遇到了什么、做了什么、事情怎样变化。主题只帮助提出方向，最终每个答案仍要落在具体情节与句子证据上。',
        [
            concept('第一次阅读抓事件骨架，不提前编结局', '先找人物、任务、阻碍、关键变化与结果。遇到空格可暂用“某个动作”或“某种感受”保持阅读，不必第一遍就解决每个词；也不必死守固定分钟数。'),
            concept('主题应是有事实支持的一句话', '“改变标牌以方便读者找书”比“爱”“坚持”更能约束选词。主题不是万能口号；一个讲调整方法的故事，不会因此让所有积极词都正确。'),
            concept('局部证据和全篇方向相互校验', '每空先看人物此刻在做什么，再查前因后果、搭配与选项差别。后文可能纠正初读印象；若主题猜测与明确行动冲突，应修改理解，不强迫文字服从猜测。'),
            concept('情绪可以混合，结尾不保证变积极', '安全返回可以让人松口气，没实现计划又可能让人失望。要标清“谁对什么的感受”，不能用开头负面、结尾正面的固定路线替代阅读。'),
        ],
        [
            example('从“看起来好看”读到“真的帮助找书”', '原创短文：Lian made colourful signs for a small reading corner. Visitors smiled at the pictures, but many still asked where to find books about gardening. Instead of guessing what was wrong, Lian spent a morning (1) ___ how people looked for books. She noticed that they searched by topic, not by cover colour. She then replaced the colour labels with topic names. The next day, visitors found books more easily. Lian realised that useful signs should begin with readers’ (2) ___.\n(1) A. watching  B. forgetting  C. hiding  D. stopping\n(2) A. prizes  B. needs  C. secrets  D. excuses', [
                ('不看选项先复述事件', 'Lian 做了漂亮标牌，但读者仍找不到园艺书；她了解查书方式，改成主题标签后，找书更容易。关键变化是用读者实际查找方式改进标牌。'),
                ('用前后证据定位第一空', 'Instead of guessing 要用实际了解替代猜测，紧接的 She noticed 说明她观察了人们的行为；spent a morning watching how ... 与此相符，选 A。'),
                ('说明为什么其余动作不合', 'watching how people looked for books 是观察人们怎样查书，后文 noticed 正好报告观察结果。forgetting/hiding/stopping how people looked for books 都不能在此结构与情境中表达这次观察；不能只因选项都是 -ing 形式，就跳过它们与 how 从句的搭配。'),
                ('把第二空连回具体变化', '读者的需要是按主题找到书，不是获得奖品、保守秘密或找借口；readers’ needs 对应刚观察到的查找方式，选 B。'),
                ('带答案回读主题', '观察行为 → 发现需求 → 更换标签 → 更容易找书，前后完整。结论是让标牌服务实际需要，不能扩大成“漂亮设计总是没有用”。'),
            ], '答案：(1) A. watching；(2) B. needs。\n补全全文：Lian made colourful signs for a small reading corner. Visitors smiled at the pictures, but many still asked where to find books about gardening. Instead of guessing what was wrong, Lian spent a morning watching how people looked for books. She noticed that they searched by topic, not by cover colour. She then replaced the colour labels with topic names. The next day, visitors found books more easily. Lian realised that useful signs should begin with readers’ needs.\n主题：观察读者怎样找书，再按实际需求改进标牌。', '先写能解释关键变化的主题句，再让每空接受原文检验；不要只圈“积极词”或熟悉搭配。'),
            example('安全回家，不等于对取消计划也高兴', '原创短文：Ben and his sister had planned a hill walk for weeks. Halfway up, thick mist covered the path, and they could no longer see the next marker. They waited, but the mist grew denser. Ben suggested that they (1) ___ to the village. His sister agreed, and they followed their earlier route downhill. Over warm drinks, they were (2) ___ about missing the summit, although both were relieved to be safe. They decided to check the forecast before arranging another walk.\n(1) A. return  B. disappear  C. race  D. rise\n(2) A. amused  B. disappointed  C. unaware  D. proud', [
                ('先抓任务与阻碍', '两人原本想登顶，浓雾让下一个路标不可见，等待后情况更差。故事需要根据能见度调整行程，不能预设一定克服困难到顶。'),
                ('以后文行动核验第一空', 'followed their earlier route downhill 表示沿原路下山返回村庄，所以 return to the village 选 A；没有竞速或消失的证据。'),
                ('区分第二空评价的对象', 'about missing the summit 说的是没能登顶的感受；计划了数周却错过目标，disappointed 有依据。relieved 评价的是安全，两种感受能共存。'),
                ('排除结尾正面套式', 'proud 或 amused 不能只因故事接近结尾就成立；unaware 又与两人明确讨论 missed summit 的情境不符。第二空选 B。'),
                ('回读保留混合结果', '他们放弃了当次目标，安全返回，同时对未登顶感到失望，并计划下次更充分准备。主题不能改写成“坚持就一定成功”。'),
            ], '答案：(1) A. return；(2) B. disappointed。\n补全全文：Ben and his sister had planned a hill walk for weeks. Halfway up, thick mist covered the path, and they could no longer see the next marker. They waited, but the mist grew denser. Ben suggested that they return to the village. His sister agreed, and they followed their earlier route downhill. Over warm drinks, they were disappointed about missing the summit, although both were relieved to be safe. They decided to check the forecast before arranging another walk.\n主题：根据情况调整计划，接受遗憾并为下次做准备。', '给每个情绪词连上它评价的具体事情；主题理解要容纳真实的失败、遗憾和混合情绪。'),
        ],
        [contrast('主题：“按读者查找习惯改进标牌”', '空泛口号：“凡事坚持都会成功”', '主题必须解释文中实际的变化和结果。'), contrast('对未登顶 disappointed', '对安全返回 relieved', '同一人物可以对不同结果有不同感受。')],
        ['不要把故事末尾自动改成积极情绪或成功结果。', '主题是对事实的概括，不能用它抹掉句中否定、限制和具体行动。', '通读用来建立理解，不是要求每篇强行用相同分钟数。'],
        ['通读事件 → 用一句话概括变化 → 逐空找证据 → 带答案回读。', '遇到新证据要修正主题猜测，而不是强迫细节配合猜测。'],
    ),

    'CLOZE-0008': guide(
        '选择动作词，先弄清人物此刻的目标，再看他实际做了什么、对象是什么、结果如何。想成功不保证已经成功；目标也可能随着新情况改变。',
        [
            concept('目标给方向，具体动作仍要有证据', '想保存一张湿画，可能晾干、夹平、重新画，也可能没来得及。只知道“想帮忙”不能直接选任何善意动作，要看可见行为和后续结果。'),
            concept('把动词与宾语、介词一起读', 'spread the sheets、fold the sheets 都语法正确，但纸张被摊开还是折起，情节不同；look for 与 look after 也涉及不同关系。不能只认一个动词的中文第一释义。'),
            concept('给每个动作建立前因与后果', '前文提供问题和条件，后文可能证明动作成功、失败或被取消。句中“打算”与“完成”必须分开，try、manage、fail 等词的结果含义也不同。'),
            concept('选择项比较是多条件筛选', '先检查事件意义，再检查搭配、动作主体、时间和方向。若两个词在完整语境中都自然，就要进一步找选项差异或说明多解，不能凭“高级”“积极”“常见”硬定唯一答案。'),
        ],
        [
            example('保存湿纸张：要与动作细节吻合', '原创短文：A cup tipped over beside Jia’s sketches. Water reached three loose sheets before she could lift them away. She wanted to dry the pages without making new folds. On a clean table, she (1) ___ the sheets out separately, leaving space between them. Then she turned on a fan at a low speed. An hour later, the pages were dry. Before putting them in a folder, she carefully (2) ___ each drawing for damage. Two were unharmed, but one still had a blurred corner.\n(1) A. spread  B. burned  C. hid  D. locked\n(2) A. exchanged  B. examined  C. invented  D. erased', [
                ('确定当下目标和限制', 'Jia 要晾干画稿且不增加折痕；材料是三张松散纸页，后文说明它们单独放在桌面且彼此留空。'),
                ('用动作细节选择第一空', 'spread the sheets out 表示把纸张摊开，与 separately、space between them 一致，选 A；burned 涉及烧毁，不能表达此处摊开并保存画稿的动作。判断时把动词与 out 连同宾语一起读。'),
                ('检查目标随时间的变化', '一小时后已经干了，放进文件夹前的新任务是检查受损情况，不再是继续晾干，也不是重新创造画作。'),
                ('用结果选择第二空', 'for damage 与后文发现两张完好、一张模糊相连，需要 examined，选 B。exchanged、invented、erased 都不能解释这次检查结果。'),
                ('回读并保留未完全成功的结果', '摊开晾干成功不意味着画稿全部恢复原样；一处仍模糊。不能因为主人公想保护画稿就擅自推出“全部完好”。'),
            ], '答案：(1) A. spread；(2) B. examined。\n补全全文：A cup tipped over beside Jia’s sketches. Water reached three loose sheets before she could lift them away. She wanted to dry the pages without making new folds. On a clean table, she spread the sheets out separately, leaving space between them. Then she turned on a fan at a low speed. An hour later, the pages were dry. Before putting them in a folder, she carefully examined each drawing for damage. Two were unharmed, but one still had a blurred corner.\n动作链：摊开晾干 → 检查损伤；干燥成功，但一张仍有损伤。', '每选一个动词，就连出“对象、具体操作、后续证据”三点；目标只是起点，结果仍由原文决定。'),
            example('开始想赶车，后来却决定先帮忙', '原创短文：Owen was hurrying towards the last bus when a man nearby dropped a folder. Papers slid across the pavement. Owen saw the bus approaching, but he stopped and (1) ___ the scattered pages. He handed them back after checking that none remained on the ground. By then the bus doors had closed, and it drove away without him. Owen had (2) ___ the bus. He checked the map, found a well-lit route and walked home.\n(1) A. printed  B. gathered  C. described  D. delayed\n(2) A. caught  B. booked  C. missed  D. driven', [
                ('追踪目标的变化', '开头目标是赶上末班车；看到文件散落后，but he stopped 表明他临时先帮助捡拾，不能继续按“赶车”目标解释所有动作。'),
                ('用宾语和下一动作确定第一空', 'the scattered pages 是散落的纸，后面 handed them back 且检查地上没有剩余，说明他先把纸收集起来，gathered 选 B。'),
                ('用实际结果确定第二空', '车门关闭、车开走且 without him，直接说明没有赶上，missed 选 C；想赶上或正在赶路不能证明 caught。'),
                ('核对搭配与干扰项', 'gather pages、miss the bus 都与对象相配。print pages 是打印新纸，describe pages 是描述纸页；booked 或 driven the bus 都没有文中行动支持。'),
                ('整段回读不改写人物动机', '他选择先帮忙，因此错过车，随后找路步行回家。文字没有说他后悔、感到骄傲或故意放弃末班车，不给动词答案附加这些未写出的心理。'),
            ], '答案：(1) B. gathered；(2) C. missed。\n补全全文：Owen was hurrying towards the last bus when a man nearby dropped a folder. Papers slid across the pavement. Owen saw the bus approaching, but he stopped and gathered the scattered pages. He handed them back after checking that none remained on the ground. By then the bus doors had closed, and it drove away without him. Owen had missed the bus. He checked the map, found a well-lit route and walked home.\n动作链：赶车 → 停下捡纸 → 还回文件 → 错过车 → 找路步行。', '当目标和行动结果不一致时，以写出的动作和结果为准；特别留意 but、by then、without 等限制信息。'),
        ],
        [contrast('wanted to catch：想赶上', 'missed：实际没赶上', '愿望、尝试和结果是不同层次。'), contrast('spread the pages out：摊开纸页', 'roll the pages up：卷起纸页', '搭配都可能成立，具体情节决定采用哪个动作。')],
        ['不要因人物想成功，就把结果动词也选成成功。', '同一段内目标可以改变，后面的动词不必服务最初目标。', '语法搭配通顺只是必要检验之一，仍要解释动作前因后果。'],
        ['当前目标与条件 → 实际动作 → 宾语和搭配 → 后续结果。', '每个动词都应能指向文本证据，而不是人物应该怎样做的想象。'],
    ),
}


FILLING_SOURCES = [
    {'title': 'British Council · Past continuous', 'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/past-continuous', 'scope': 'FILL-0002：过去过程与过去事件的观察方式；时间线、人物及示范推理原创。'},
    {'title': 'British Council · Present perfect simple and continuous', 'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/present-perfect-simple-continuous?page=1', 'scope': 'FILL-0002：现在完成一般与进行形式的联系和区别；不声称单个时间词强制唯一答案。'},
    {'title': 'British Council · Passives', 'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/passives?page=1', 'scope': 'FILL-0003：被动结构与不同时态的完整助动词链；不由物作主语直接推出被动。'},
    {'title': 'Cambridge Dictionary · Open', 'url': 'https://dictionary.cambridge.org/dictionary/english/opened', 'scope': 'FILL-0003：open 描述开始营业/开放时的及物与不及物用法，支持 opened 与 was opened 的语境区分。'},
    {'title': 'British Council · Participle clauses', 'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/c1/participle-clauses', 'scope': 'FILL-0004：分词形式、动作主体关系和 after 等之后的结构；教学句子另行原创。'},
    {'title': 'Cambridge English Grammar Today · Word formation', 'url': 'https://dictionary.cambridge.org/grammar/british-grammar/word-formation_2', 'scope': 'FILL-0005：派生与词形变化不能机械添加词缀，具体形式需核对；示例语境原创。'},
    {'title': 'Cambridge English Grammar Today · Adverbs', 'url': 'https://dictionary.cambridge.org/us/grammar/british-grammar/adverbs_2', 'scope': 'FILL-0005、0006：副词的修饰职能，区别于系动词后说明主语性质的形容词。'},
    {'title': 'British Council · Comparative and superlative adjectives', 'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/comparative-superlative-adjectives', 'scope': 'FILL-0006：比较形式与比较范围；原创路线距离用于解释为何背景总数量不直接决定等级。'},
    {'title': 'Cambridge English Grammar Today · Possession', 'url': 'https://dictionary.cambridge.org/grammar/british-grammar/possession-john-s-car-a-friend-of-mine', 'scope': 'FILL-0007：单数、规则复数与不规则复数名词的所属形式。'},
    {'title': 'Purdue OWL · How to Use Articles', 'url': 'https://owl.purdue.edu/owl/general_writing/grammar/using_articles.html', 'scope': 'FILL-0008：冠词的特指/非特指及 a/an 与紧邻声音的关系；人物、物品和回指情境原创。'},
    {'title': 'Cambridge English Grammar Today · Before', 'url': 'https://dictionary.cambridge.org/us/grammar/british-grammar/before', 'scope': 'FILL-0009：before、by 与 until 的时间关系；通知中的精确时点条件为原创教学设定。'},
    {'title': 'Cambridge English Grammar Today · Prepositions', 'url': 'https://dictionary.cambridge.org/us/grammar/british-grammar/prepositions_2', 'scope': 'FILL-0009：介词表达空间、时间和逻辑关系，不能只靠固定词组判断。'},
    {'title': 'Cambridge Dictionary · Succeed', 'url': 'https://dictionary.cambridge.org/us/dictionary/english/succeed', 'scope': 'FILL-0009：succeed in doing 的常用结构以及 succeed at 表活动成功的用法；具体标签情境另行原创。'},
    {'title': 'Cambridge English Grammar Today · Personal pronouns', 'url': 'https://dictionary.cambridge.org/us/grammar/british-grammar/pronouns-personal-i-me-you-him-it-they-etc.', 'scope': 'FILL-0010：人称代词的对象、主格和宾格；原创语境区分名词距离与真正所指。'},
    {'title': 'Cambridge English Grammar Today · Reflexive pronouns', 'url': 'https://dictionary.cambridge.org/us/grammar/british-grammar/reflexive-pronouns-myself-themselves', 'scope': 'FILL-0010：主宾同指与反身强调的区别；自学装订情境原创。'},
    {'title': 'Cambridge English Grammar Today · It', 'url': 'https://dictionary.cambridge.org/it/grammatica/grammatica-britannico/it-as-empty-subject', 'scope': 'FILL-0010：形式主语和 find + it + 评价 + to do 等形式宾语结构；原文语法正文为英语。'},
    {'title': 'Cambridge English Grammar Today · Defining and non-defining relative clauses', 'url': 'https://dictionary.cambridge.org/uk/grammar/british-grammar/relative-clauses-defining-and-', 'scope': 'FILL-0011：关系从句类型、主宾职能与省略边界；不把 that 的不同用法混成一个规则。'},
    {'title': 'BBC Learning English · Whether and if', 'url': 'https://downloads.bbc.co.uk/learningenglish/features/qanda/bbc_qanda_whether_if.pdf', 'scope': 'FILL-0011：whether 与 if 的区别，特别是不定式前是否表达用 whether；原创维修选择情境。'},
]
