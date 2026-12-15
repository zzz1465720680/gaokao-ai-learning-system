"""Seven original explain-first lessons for filling and reading.

Stable knowledge-card IDs and their existing titles are retained by the builder.
Passages, answer comparisons, and diagnostic records are authored demonstrations,
not unseen assessment evidence or official examination material. References only
support the named language/reading principles. Human review remains pending.
"""

from .teaching_guides import concept, example, contrast, guide


CONTEXT_READING_GUIDES = {
    # 无提示词·并列连词与句首逻辑词
    'FILL-0012': guide(
        '连接词像给两块信息标关系：是再加一件事、说明结果，还是提醒“如果不这样就会怎样”？意思想清楚后，还要看看这个词能不能在现有标点和句子结构里工作。',
        [
            concept('先把两边各自说的事读清楚', '完整分句通常能说出“谁做什么/谁是什么”。The lid is loose 与 the box cannot be carried safely 各有主谓；loose and wet 只是并列的两个性质。连接层级不同，不能一看到两个词就按两句分析。'),
            concept('逻辑来自语境，不来自褒贬相反', '困难之后仍完成任务，是结果不符合预期；便宜与轻巧可以是补充，也可以在某个特定比较中形成对照。先用中文说明关系，再选 and、but、or、so 等。两个句子都通顺，不保证任何连接词都合意思。'),
            concept('but 与 however 意思接近，结构不同', 'but、yet 可以连接两个并列分句；表示“然而”的 however 是连接副词。书面表达中，两个独立分句不能只用逗号加 however 拼起来，可在前面用句号或分号。句首有 however 也不代表后文一定是作者自己的观点。'),
            concept('允许多种表达，但要说清选择条件', '若只给两项事实，and 和 but 有时都成立，差别是补充还是突出落差。只有任务明确要求某种关系、给出候选词或限定标点，才据此缩小答案。不能把一份参考答案变成其他自然表达都错误。'),
        ],
        [
            example('祈使句后，or 怎样表达“否则”？',
                '原创完整情境：The drama club has packed costumes into several identical boxes. The labels are the only way to tell the contents apart without opening the boxes. Before the boxes leave the room, Mei says, “Write the names on the labels now, ___ we may mix up the costumes at the theatre.” Everyone stops to check the names.\n本示范在 and / or / so / but 中选择，保留 Mei 对“不写标签”的警告。\n读词提示：identical＝外观相同的；contents＝里面的东西；mix up＝弄混。',
                [
                    ('先确定说话目的', 'Mei 要大家现在写名字，担心的是不这样做会弄混服装。不是说写标签会造成混乱，也不是单纯列出第二个动作。'),
                    ('展开省略的条件意思', 'Write ... now, or ... 可理解为“现在写；如果不写，可能会弄混”。or 在此不要求在两个名词或地点之间作普通选择。'),
                    ('检查两边结构', 'Write ... 是省略主语 you 的祈使句；we may mix up ... 是有主语 we 的分句。用并列连词 or 可以连接这两块信息。'),
                    ('逐项核对含义', 'and 在这里容易把混乱读成照做后的后续情形；so 表结果，同样把方向接反。but 没有准确给出“不照做”的警告条件。给定四项中 or 对应所需关系。'),
                    ('回读并保留语气', 'may 表示可能，不是必然。答案不应被扩写成“不贴标签就一定发生事故”；原文只说明弄混服装的风险。'),
                ],
                'Write the names on the labels now, or we may mix up the costumes at the theatre.\n答案：or。现在把名字写在标签上，否则到剧院时我们可能会弄混服装。\n若不限候选，otherwise 也可表达这类“否则”条件；本示范限定 and / or / so / but，四项中选择 or。使用分号或另起一句也是清晰的书面安排，不能把它们说成 otherwise 唯一允许的标点。',
                '遇到“祈使句 + 连词”，把隐藏关系展开成“照做会怎样”或“不照做会怎样”。选词后再核对情态词有没有被你翻译得过强。'),
            example('同样是“不过”，为什么要检查标点？',
                '原创完整情境：The model-making club had only a few pieces of wood left. The materials were limited, (1) ___ the members built a useful display stand. They used small offcuts to support the shelves. The stand was plain. (2) ___, it held every model securely, so the club kept it for its exhibition.\n第 1 空比较 but / yet / however / and；第 2 空比较 however / therefore / moreover / similarly。本示范希望两处都突出“有局限，仍有实用结果”的转折，保留所有标点。每空填一个词；第 2 空注意句首大小写。\n读词提示：offcuts＝裁切后剩下的小块材料；plain＝朴素的；securely＝稳当地。',
                [
                    ('先把内容关系说出来', '材料有限，人们可能担心做不好；结果仍搭成实用展架。外观朴素，也不妨碍稳稳放住模型。两处都在修正一种可能预期。'),
                    ('按第一处的逗号检查连接', 'The materials were limited 与 the members built ... 都是完整分句。but 或 yet 能直接连接，填入后意思和现有标点相配。'),
                    ('说明 however 为什么不能直接放第一空', '表“然而”的 however 不是这里需要的并列连词。The materials were limited, however the members built ... 会用逗号硬接独立分句；可改成分号加 however,，但本示范要求保留标点。'),
                    ('检查第二处句界和候选', '前句已经用句号结束，空后有逗号，However, it held ... 自然建立转折。Therefore 会把“稳稳放住模型”写成“外观朴素”造成的结果，原文没有这一因果；Similarly 表相似关系，也不能说明朴素和稳固之间的落差。'),
                    ('保留语法可行但关系较弱的表达', '第一空 and 可以并列事实，第二空 Moreover 可以添加另一事实，两者本身并非语法错误；只是本示范明确要求突出转折。第二处若不限候选，Nevertheless 或 Nonetheless 等也可表达相近关系；若重新安排标点，句首 But/Yet 也可以使用，不能声称只有 however 一词合法。'),
                ],
                'The materials were limited, but the members built a useful display stand. They used small offcuts to support the shelves. The stand was plain. However, it held every model securely, so the club kept it for its exhibition.\n示范答案：(1) but / yet；(2) However。第 1 空的 and 在纯补充读法下也合语法，但没有同样突出本例指定的转折。',
                '每次分两遍检查：第一遍用中文说关系，第二遍只看分句边界与标点。若候选仍不止一个，解释各自读法，不靠“更常考”硬排除。'),
        ],
        [contrast('Write the name, or we may mix things up.：不照做的风险', 'Write the name, and we can identify it.：照做后的结果', '祈使句后的连词由条件方向决定。'), contrast('The stand was plain, but it was useful.', 'The stand was plain. However, it was useful.', '意思相近不代表连接结构与标点可以照搬。')],
        ['不能用“前后都是完整句子”就认定只能用并列连词；从属结构也要结合全句判断。', '不能把语境允许的 and 或另一种转折表达无理由判错。', '逻辑词表达信息关系，不自动决定题目答案在哪一侧。'],
        ['两边内容 → 所需关系 → 连接层级与标点 → 候选是否仍有多解。', '能说明为什么选，也能说明换一个词会改变哪里。'],
        [{'text': 'The materials were limited', 'role': '第一分句', 'note': '材料有限：先承认限制'}, {'text': ', but', 'role': '并列连接', 'note': 'but 连接前后两句，突出预期落差'}, {'text': 'the members built a useful display stand', 'role': '第二分句', 'note': '成员仍做出了实用展架：实际结果'}],
    ),

    # 主谓一致
    'FILL-0013': guide(
        '长主语读得乱时，先问“到底是什么东西在发生变化”。谓语跟这个真正的主语配合，不是跟离空格最近的名词比赛距离。',
        [
            concept('中心词决定这一组名词主要在说什么', 'the box of cables 说的是一个盒子；the cables in the box 说的是多根线。of cables 与 in the box 都提供说明，却不把 box 和 cables 在各自句中的地位互换。先缩成 box 或 cables，再检查谓语。'),
            concept('with 这一类补充不能当成 and', 'The keeper, together with two helpers, ... 的主语中心仍是单数 keeper；The keeper and two helpers ... 则通常把三人并列作主语。不要只因为汉语都能译出“和”就用同一个谓语形式。'),
            concept('固定数量结构需要整组理解', 'the number of ... 谈“数量这个数值”，通常按单数；a number of ... 意为“若干……”，接复数名词时按复数。不是所有 number 都决定单数，也不是所有 of 后的复数都会决定主句谓语。'),
            concept('整个活动也可以当作一件事来谈', 'Checking the labels takes care. 中 checking the labels 整体是主语，表示检查标签这件活动，谓语用单数 takes。labels 是 checking 的对象，不是 takes 的主语。'),
            concept('人称、时态和数是不同检查层', '主语是单数不等于一定填 is：过去可用 was，完成形式可能用 has done，I/you 又有人称形式。集合名词还可能受意义和英语变体影响；不要把本课几个清楚例子推广成一条没有例外的“就近口诀”。'),
        ],
        [
            example('同样有 box 和 cables，主语中心却交换了',
                '原创完整情境：Ava is checking the equipment room now. One closed box contains six cables. The box of cables (1) ___ (be) beside the door. The cables in a second, open box (2) ___ (be) ready for the recording session. Ava checks each cable before carrying anything away.\n按眼前的状态补全两个一般现在时谓语。\n读词提示：cable＝线缆；recording session＝录制活动。',
                [
                    ('先读清两句话各自描述什么', '第一句描述那个装着六根线的盒子放在哪里；第二句描述另一个敞口盒里的线是否备好。两句都提盒子和线，但谈论中心不同。'),
                    ('划开第一句的主语内部', 'The box / of cables：box 是单数中心，of cables 说明盒里装的物品。缩成 The box is beside the door，第一空 is。'),
                    ('划开第二句的主语内部', 'The cables / in a second, open box：cables 是复数中心，in ... box 说明位置。缩成 The cables are ready，第二空 are。'),
                    ('解释最容易误选的词', '第一空填 are 是被紧邻的 cables 带偏；第二空填 is 是被紧邻的 box 带偏。这里两个错误都来自用距离代替结构，而不是没有背熟 be 的变化。'),
                    ('把时间限制一起核对', 'is checking ... now 与 ready 描述当前检查中的状态，因此示范采用现在时。若故事明确改到昨天，可对应 was / were；那是时间改变，不是主语中心改变。'),
                ],
                'The box of cables is beside the door. The cables in a second, open box are ready for the recording session.\n答案：(1) is；(2) are。一盒线在门边；另一敞口盒里的线已经备好。',
                '把主语压缩成一个中心词后配谓语，再把修饰放回去。换成 a list of names / the names on a list 时，也用同样方法判断。'),
            example('number、若干人和一项活动，分别怎样配？',
                '原创完整情境：The repair club now has twelve volunteers; it had eight at the start of this term. Its report says, “The number of volunteers (1) ___ (have) increased since the term began.” At this moment, a number of volunteers (2) ___ (be) checking donated clocks. Checking the clocks carefully (3) ___ (require) patience, so the organiser does not ask anyone to rush.\n第 1 空已给 increased，补完成时助动词；第 2 空补现在进行时助动词；第 3 空用一般现在时描述活动要求。\n读词提示：donated＝捐来的；patience＝耐心。',
                [
                    ('认清第一句的测量对象', '人数从八到十二，The number ... 谈人数这个数值。主语整体按单数；完成时只缺 have 的相应形式，因此填 has，不重复再写 increased。'),
                    ('认清第二句的行动主体', 'a number of volunteers 表示若干位志愿者，真正执行检查的是这些人。At this moment 指现在正在，be 配复数主体，填 are，和已有 checking 组成 are checking。'),
                    ('给第三句找完整主语', 'Checking the clocks carefully 整体表示认真检查钟表这件活动；clocks 是被检查的对象。一般现在时谓语用 requires，不是跟 clocks 写 require。'),
                    ('排除统一套词形的做法', '第一、二空都有 number，但 the number 与 a number of ... 的功能不同；不能都填单数。第三空的 -ing 在主语内部，也不表示整句一定要用进行时。'),
                    ('回读并分开三个任务', 'has increased 报告到现在的人数变化，are checking 描写眼前动作，requires 陈述活动的一般要求。主谓一致相容，不等于三句必须用相同的时态。'),
                ],
                'The number of volunteers has increased since the term began. At this moment, a number of volunteers are checking donated clocks. Checking the clocks carefully requires patience.\n答案：(1) has；(2) are；(3) requires。',
                '先给主语整组写一个中文名称：“人数”“若干志愿者”“认真检查这件事”。再分开核对时态、助动词与单复数，避免一个关键词包办所有判断。'),
        ],
        [contrast('The box of cables is ...：谈一个盒子', 'The cables in the box are ...：谈多根线', '位置最近的词不是主谓配合依据，结构中心才是。'), contrast('The number of volunteers has increased.：人数增加', 'A number of volunteers are checking.：若干人在检查', '先理解整个数量结构，再决定数。')],
        ['不要忽略介词短语里也有名词，但它们不因此成为主句主语。', '不能把 together with 等补充结构自动等同 and 并列主语。', '主语中的 -ing、宾语复数和过去时间各自有作用，不可互相替代判断。'],
        ['找到完整主语 → 识别中心或整体活动 → 检查人称与数 → 放入所需时态。', '遇到特殊结构或英语变体，按实际用法解释，不靠最近名词机械决定。'],
        [{'text': 'The box', 'role': '主语中心', 'note': '一个盒子，单数'}, {'text': 'of cables', 'role': '主语内的修饰', 'note': '说明装什么；cables 不接管主句谓语'}, {'text': 'is', 'role': '现在时谓语', 'note': '配单数 box'}, {'text': 'beside the door', 'role': '位置说明', 'note': '告诉我们盒子在哪里'}],
    ),

    # 语法填空限时训练与考点归因
    'FILL-0014': guide(
        '这一课先教你看懂“哪里没懂”。不用先交一份测验，也不以固定分数判定过关。看过示范、重做熟题、独立解释新语境，提供的是不同证据；把它们分清，才知道下一步该补什么。',
        [
            concept('错因要写到判断过程', '“错在语法”太宽；“见到 labels 是复数，就把整句主语当复数”才指出哪里出了偏差。记录原句、自己的想法、决定答案的证据和更正后的判断，不只抄答案或考点编号。一个空可以涉及多个因素，但要说清主要误判发生在哪里。'),
            concept('错误数要配同类题总数这个分母', '某考点错三次，要问是在六次还是十八次独立尝试中错三次。错误率是该类别错误次数除以该类别已判定尝试次数。只看错误总数容易把“遇到得多”误当“最不会”；仍需看题目难度和具体理由。'),
            concept('小样本和未判定答案要留白', '一个冠词空错了，记录是一错一试，不能据此说所有冠词都不会。没有遇到某考点时是“暂无证据”，不是零错误率。若题目有自然的替代答案或判定还不清楚，先单列待核对，不强塞进错误统计。'),
            concept('熟题重做与新语境迁移分开记录', '看了解析后改对，说明能跟上更正；再次答熟题，可能含有答案记忆。换人物、结构或语境后仍能指出依据，才增加迁移证据，但少数新题也不能证明长期稳定。自评“我理解了”有价值，却不等同独立作答记录。'),
            concept('复习顺序和时间安排为理解服务', '可以先回看一个已暴露的误判，再按自己的需要选择是否练习。若以后想观察用时，应区分阅读、推理和查词等环节；本课不规定统一分钟数，也不设固定分数作为进阶门槛。'),
        ],
        [
            example('同样错三次，为什么不能直接排“最弱考点”？',
                '原创诊断记录，数字仅用于本例说明：Lin 有 25 个已判定的首次独立尝试。按每空主要考点互斥归类，时态 18 次中错 3 次，非谓语 6 次中错 3 次，冠词 1 次中错 1 次；错误另记主要误判步骤。另外有 1 个连接词空有两种可能读法，尚未判定，单列在这 25 次之外；看过示范后的重做也未计入。\n其中一处原文：Yesterday, Lin sorted the club photographs. Before ___ (put) them into envelopes, she checked the dates on the back. Then she wrote a short list for the next meeting.\nLin 写 put，理由是“前面有 Yesterday，所以这段都用过去式”。现在演示怎样从记录确定一个可补的步骤。',
                [
                    ('先核对统计口径', '三类总数是 18 + 6 + 1 = 25，各次只按主要考点进入一类，答对的尝试也计入分母；待核对的连接词和熟题重做另记。若改用多标签统计，各类次数会重叠，不能再把它们直接加成总题数。'),
                    ('给错误数补上分母', '时态为 3/18，约 16.7%；非谓语为 3/6，即 50%；冠词为 1/1，即 100%。这些只是这批已判定尝试的记录，不是对以后任何题的成功概率。'),
                    ('解释数字不能单独定优先级', '非谓语与时态都错三次，但所遇次数不同。冠词的 100% 又只有一次，证据太少，不能因此判定冠词一定最弱。题目难度、是否猜对、错误理由也值得一起看。'),
                    ('回到完整句子找实际误判', 'Yesterday 给过去叙述背景；sorted、checked、wrote 已分别承担谓语。Before 后保留省略主语的活动表达，这里用 putting；并非全段每个动词形状都要变成一般过去式。'),
                    ('用修正后的理由安排下一步', '这一处主要误判是没有区分谓语和非谓语，可先回看 FILL-0004 的位置分析，同时保留“时间词影响范围”作为关联提示。不能因为出现 yesterday 就只归为时态错误；也不用等某个分数达标才能继续理解。'),
                ],
                '更正句：Before putting them into envelopes, she checked the dates on the back.\n可记错因：“把过去背景误当所有位置都填过去式；先找 checked，再判断 before 后活动的形式。”\n统计结论：这批记录提示非谓语值得回看；冠词只有一次，暂不排名。连接词空仍待核对，不计为错。若另改成完整从句 Before she put them into envelopes, ...，put 可作过去式谓语，但已经增加了主语 she，不能与当前省略主语的结构混看。',
                '复盘时同时带上“错几次/试几次”和一条真实判断过程。样本少就保留不确定，先修能明确指出的步骤，不把百分比当能力标签。'),
            example('原题已经会背了，怎样看出能不能换个句子理解？',
                '原创完整学习记录：首次看到 “The box of spare buttons ___ (be) on the shelf now.” 时，Kai 写 are，理由是“buttons 是复数”。看过拆句示范后，他改成 is，并能跟着解释“中心是 box”。第二天重看同一句又写 is，但说“我记得答案”。这两次是更正和熟题重做。\n再看一段新的原创示范：The sewing club is preparing its materials now. The labels on each box (1) ___ (be) clear. Reading the labels carefully (2) ___ (help) members find the right colours. The organiser puts the boxes back after checking them.\n两空用一般现在时。下面把新句子的理由完整讲出来；阅读这份示范本身也不记成 Kai 或你的独立测验。',
                [
                    ('先给已有记录分类', '原题首次 are 暴露了中心词识别问题；看解析改成 is 是得到帮助后的更正；第二天记得 is 是熟题记忆证据。不能把三个记录当作三道互不相同的新题计算通过率。'),
                    ('让新句子的表面线索发生变化', '第一空的主语是 The labels on each box，中心为 labels，复数；each box 虽离空格近，仍只在修饰短语内。答案 are，恰与原题 is 不同。'),
                    ('换一种主语结构再检查理由', '第二空主语是 Reading the labels carefully，整体说认真读标签这项活动。labels 是 read 的对象，谓语用 helps，不能照最近复数名词写 help。'),
                    ('区分答案对与理由可靠', '即使两空都写对，若理由仍是“凭印象”，还需要澄清结构；若能独立解释中心词和活动主语，就增加这两种情境的理解证据。这里展示的答案已经可见，所以不能再把阅读后的填写包装成未见题表现。'),
                    ('给进展一个有限而准确的描述', '可记录“已理解原题更正；熟题能回忆；见过标签与活动主语两个新示范”。是否愿意以后尝试未见语境由学习者选择；不从这一小段宣布主谓一致已经永久掌握。'),
                ],
                'The labels on each box are clear. Reading the labels carefully helps members find the right colours.\n答案：(1) are；(2) helps。\n原题：box → is；新示范：labels → are，Reading ... 这件事 → helps。记录应分别保留首次误判、更正、熟题重做与示范阅读的来源。',
                '换语境时，不只换人名，还可以换主语中心和干扰词的位置。学习记录描述“在什么帮助下理解了什么”，比一个固定通过标签更能指向下一步。'),
        ],
        [contrast('3 次错误 / 18 次同类尝试', '3 次错误 / 6 次同类尝试', '错误数相同，接触机会不同；比较时仍要核对难度与作答条件。'), contrast('看过答案后重做同题', '在未见过的语境中独立说明依据', '两者都可帮助学习，但提供的证据不同，不能混算。')],
        ['某类零尝试不能写成错误率 0%；一错一试也不能直接定义为最弱。', '多标签可以辅助理解，但分母口径必须一致，不能重复加总。', '自然的替代答案应先核对；参考答案不同不自动意味着学习者错误。', '读完示范、点自评、重做熟题都不自动等于独立迁移表现。'],
        ['原句与想法 → 定位误判步骤 → 核对替代答案 → 记录帮助程度和分母。', '先补能解释清楚的一处；是否练习、何时观察用时，可按自己的学习需要选择。'],
    ),
    # 标题判断
    'READ-0007': guide(
        '标题像给整篇文章写一个短短的名字。它不用把每个细节塞进去，却要让人猜对文章主要在讲什么、重点是什么，以及结论有多大。某个词出现很多次，只能帮你找方向，不能替你选标题。',
        [
            concept('先写一句自己的概括，再看标题', '可以从“谁/什么，遇到什么情况，发生什么变化或得到什么解释”入手。叙事可能重点在变化，说明文可能重点在机制，讨论文可能重点在比较与限制。概括以实际全文为准，不先套固定文体结论。'),
            concept('覆盖主线，不等于列全细节', '标题可以抓住组织全文的一条线，把一项活动的目的、过程和结果包在里面。它不必写出每个人名、每件工具或每段中的一个名词；只概括偶然小细节才可能过窄。'),
            concept('既查范围，也查结论有没有被加大', '一间修理室的尝试，不能命名成世界修理业的全部历史；有人学会一点技巧，也不能改成所有居民都成为专家。过宽与夸大相关，却不完全一样：一个是范围失焦，一个是声称了未被证明的结果。'),
            concept('同义概括可以胜过原词堆叠', '标题可以用新的词组概括全文，不要求复制高频词。生动标题或比喻也可能合适，但必须说得出它对应哪条主线；“听着好看”或“词都认识”都不能单独决定答案。'),
        ],
        [
            example('一张修理桌的主线，不只是一罐胶水',
                '''原创完整示范短文。
[1] On the first Sunday of each month, a corner of Brook Lane Hall becomes a repair table. Residents bring small household objects and work beside volunteers. The organisers ask visitors to stay with their own object, so the session is more than a place to leave something broken.
[2] When Ellen brought a wooden toy with a loose wheel, a volunteer showed her how to find the worn part before choosing a repair. At another table, neighbours compared ways of stitching torn bags. They explained each step and let the owners try it themselves.
[3] Some objects could not be repaired with the tools available. Their owners still left with a clearer idea of the problem. The organisers kept a list of skills people wanted to share at the next session. They described the table as a way to care for objects and learn from one another, not as a promise to fix everything.
示范问题：Which title best represents the passage?
A. The Complete History of Household Repairs
B. Checking the Loose Wheel of a Wooden Toy
C. A Repair Table Where Neighbours Learn Together
D. How Every Resident Became a Repair Expert
读词提示：household＝家用的；worn＝磨损的；stitch＝缝补；expert＝专家。''',
                [
                    ('用一句话收拢三段', '居民带物品来，与志愿者一起查问题、尝试修理并交流技巧；即使修不好，也可多理解问题。主线是共同修理中的学习，而不只统计修好多少件。'),
                    ('给各段找在主线中的位置', '第一段介绍参与方式，第二段用玩具与袋子展示共同操作，第三段说明限制及延续交流的计划。C 能把这些作用连起来，不必列出所有物品。'),
                    ('核对过宽的选项', 'A 扩大成全部家用品修理史；文中没有历史发展过程，范围远超过一个地点的活动。不是因为 history 这个词难，而是文章没有相应内容。'),
                    ('核对真实细节是否足够', 'B 的松动轮子确实出现在第二段，所以很容易让人觉得对得上；但它只是参与者共同查问题的一个例子，不能涵盖缝包、参加方式和邻里分享。真实不等于适合做全文标题。'),
                    ('核对夸大结果', 'D 的 every、expert 将参与学习变成全体成专家；末段还明确说不能修好所有物品。C 的 learn together 描述实际过程，没有承诺全能结果。'),
                ],
                '选 C：A Repair Table Where Neighbours Learn Together。它既点明修理活动，也点明全文反复展开的共同学习方式。A 过宽，B 只概括真实的局部细节，D 夸大结果。',
                '比较标题时给它配一句话：“这篇文章主要是关于……”。如果配出来只剩一段细节，或变成文章没有讨论的大领域，就回到全文主线。'),
            example('合适的标题，可以不重复文章里的物品名',
                '''原创完整示范短文。
[1] When the handle broke off Mina's favourite mug, she left it beside the sink for several days. Her grandfather had painted its blue birds, and she did not want to throw the mug away. Yet she no longer trusted the damaged handle for carrying a hot drink.
[2] One afternoon, she noticed pencils rolling across her desk. She cleaned the mug and placed it on a low shelf within easy reach. The round opening held her pencils, and the birds faced the chair where she drew. She did not glue the handle back or pretend the mug was ready for tea again.
[3] The change did not erase the damage. It gave a valued object a different place in her everyday life. Mina later said that keeping something did not always mean using it exactly as before.
示范问题：Which title best fits the whole passage?
A. A New Use for an Old Favourite
B. The Blue Birds Painted by a Grandfather
C. A Method for Repairing Every Broken Handle
D. Why New Cups Are Always Better
读词提示：mug＝马克杯；handle＝把手；valued＝珍爱的；erase＝消除。''',
                [
                    ('先追踪变化，不只数名词', '杯子原先盛热饮，把手坏后闲置，后来装铅笔。祖父画的鸟解释她为何珍爱它，但主要事件是旧物得到新用途。'),
                    ('检查标题 A 的同义概括', 'old favourite 指珍爱的旧杯，new use 指装铅笔；没有照抄 mug、pencils，也仍准确命名全篇的变化。不能因标题缺高频词 mug 而排除。'),
                    ('解释熟悉细节为何不够', 'B 几乎全是文中出现的词，却只描述图案和来历，遗漏把手损坏、改作笔筒以及最后的想法；词汇重合高不等于范围合适。'),
                    ('分别核对另外两项的错误', 'C 声称教修所有把手，可正文明确没有把把手粘回去；D 把故事变成赞美新杯子的普遍判断，正文没有购买新杯，更没有 always 的依据。'),
                    ('保留结局的限定', '新用途不等于杯子修好，也不等于破损没有影响。A 只说改变用途，符合第三段“损伤仍在”的限制，比“恢复如新”准确。'),
                ],
                '选 A：A New Use for an Old Favourite。一个珍爱的旧杯虽然损坏，仍能通过新用途留在生活里。标题可作同义概括，不必复制 mug 或 pencils。',
                '对于故事类标题，试着写“开始怎样→后来怎样”。再检查候选是否抓住这个变化，以及有没有把有限结果说成彻底修好或普遍规律。'),
        ],
        [contrast('涵盖主要对象与贯穿全文的变化', '罗列每段出现过的全部名词', '全文概括需要组织主线，不需要把标题写成目录。'), contrast('A New Use for an Old Favourite：同义概括', 'The Blue Birds ...：原词很多但只抓细节', '看意义覆盖，不凭原词数量决定。')],
        ['标题不一定包含高频原词，也不一定复述最后一句。', '过窄、过宽、夸大和无依据是不同问题，说明具体错在哪里。', '带有限定或较朴素的标题仍可能准确，不要仅按新颖程度选择。'],
        ['概括全文主线 → 比较候选范围 → 检查限制与新增结论。', '标题可以换词，但不能把文章换成另一篇。'],
    ),

    # 逻辑关系·因果
    'READ-0016': guide(
        '“这之后发生了那件事”和“这导致了那件事”不一样。阅读里先看作者到底给了哪一种关系，再判断选项有没有把时间顺序、同时变化或某人的猜测偷偷升级成原因。',
        [
            concept('先按意义画出原因到结果的方向', 'A caused B 与 B resulted from A 都表示 A → B，词序却不同。because 常引出原因，so/therefore 常引出结果或推论；不能把排在前面的句子永远当原因，也不能见 therefore 就默认后面的结论已经被充分证明。'),
            concept('时间先后和相关都不自动证明因果', '一项活动开始后借书增加，可能与活动有关，也可能同时有其他变化。两组人表现不同，还要问分组前是否已不同、参加是否自选、测的是否同一指标。指出这些缺口，不是在断言活动完全没有作用。'),
            concept('文本说谁导致了什么，仍要保留范围', '“这次报告认为纸张卡住导致延迟”可回答报告中的原因；不能自行扩大成这台机器所有故障都由纸张造成。contributed to 表示起了作用，不自动等于唯一原因；may 表示可能，也不等于已证明。'),
            concept('因果链可以跨句，但不能倒推唯一原因', 'A 导致 B，B 又导致 C，文本证据充分时可以连成 A → B → C。只看到 C，并不就能排除其他原因；也不能把结果反写成原因。每一根箭头都要能找到证据。'),
        ],
        [
            example('纸张卡住，怎样一步步影响通知分发？',
                '''原创完整示范短文。
[1] The drama club planned to hand out its programmes at five. At four, the printer stopped while the club secretary was producing the final copies. The front desk received the programmes twenty minutes later than planned.
[2] The technician's report explained what had happened. Several curled sheets had jammed the paper feeder, preventing more sheets from entering. Clearing them and restarting the print job took extra time, so the secretary could not send the programmes to the front desk by five.
[3] The report identified this paper jam as the cause of that day's printing delay. It did not say that the printer was permanently damaged. The club kept the remaining paper flat and tested a few sheets before the next print job.
示范问题：According to the report, why did the front desk receive the programmes late?
A. The secretary decided to cancel the play.
B. A paper jam interrupted printing and took time to clear.
C. The late delivery caused the sheets to become curled.
D. The printer could never produce another programme.
读词提示：programme＝演出节目单；curled＝卷曲的；paper feeder＝进纸器；jam＝卡住。''',
                [
                    ('先分开时间描述与原因证据', '第一段只说打印停止、节目单晚到，给了事件时间线；第二段才由技术报告解释卡纸和处理时间，不能只因先停机后晚到就完成因果判断。'),
                    ('逐条连出已有箭头', '卷曲纸卡住进纸器 → 无法继续进纸 → 清理和重启花额外时间 → 无法在五点前送到。每步都在报告中有对应内容。'),
                    ('核对选项 B 的概括', 'interrupted printing 对应停止进纸，took time to clear 对应清理耗时，两项共同说明这次延迟。它没有额外增加秘书动机或机器长期状态。'),
                    ('检查因果倒置和无依据', 'C 把晚送达反写成纸张卷曲的原因，方向与报告相反；A 引入取消演出，完全没有证据。迟到不意味着取消。'),
                    ('限制结论适用范围', 'D 的 never 声称机器此后永久不能打印，与报告明确未判断永久损坏不同。当前答案只解释这一天的延迟，不能用于所有以后故障。'),
                ],
                '选 B。根据这份报告，卡纸中断打印，清理及重启所需时间造成了本次送达延迟。因果链方向是“卡纸→打印延误→送达晚”，不能倒过来。',
                '问 why 时先找真正解释原因的句子，再把中间步骤连接起来。若只是前后发生而无解释证据，就先保留因果上的不确定。'),
            example('读书活动参加者读得更多，能证明活动造成差异吗？',
                '''原创完整示范短文；以下数字是教学情境设定，不是真实研究数据。
[1] A library invited adults to join an optional reading circle. Ten joined and twenty declined. In the following month, members of the circle reported finishing an average of three books, while the other group reported one. A notice called the difference “a useful starting point for discussion”.
[2] The organiser checked an earlier questionnaire. Before the circle began, the people who later joined had already reported reading more often. Participants had chosen whether to join; the library had not assigned them to comparable groups. Both sets of figures came from the readers' own reports.
[3] The organiser said the circle might encourage reading, but this comparison alone did not show how much of the difference it caused. She suggested gathering more information before making a stronger claim. The report did not measure reading comprehension or examination scores.
示范问题：Which conclusion is supported by this comparison?
A. Joining the circle caused every member to read exactly two extra books.
B. The circle could not possibly help anyone read more.
C. Members reported a higher average, but the comparison does not establish how much the circle caused it.
D. The circle proved that all readers would understand every book better.
读词提示：optional＝自愿的；average＝平均数；questionnaire＝问卷；comparable＝可比较的；comprehension＝理解。''',
                [
                    ('先照原样读出观察结果', '后一个月，参加者自报平均三本，未参加者自报平均一本。平均差两本是组间汇总差，不是说每个人都恰好差两本。'),
                    ('找不能忽略的先前差异', '参加者是自己选择加入的，而且活动前已报告更常读书。两组起点不同，不能把活动后的全部差异都归给活动。'),
                    ('保留数据来源和测量对象', '数据来自自报的读完本数，不是独立核实的阅读时长，更不是理解力或考试成绩。D 既更换指标，又扩大到 all/every。'),
                    ('区分证据不足与效果为零', 'A 把组间差额改成每个人由活动造成的增长；B 则走向另一极端，声称绝无帮助。当前比较不足以确定因果大小，不等于证明没有作用。'),
                    ('核对 C 的两部分', '前半保留已观察到的平均数差异，后半保留作者对因果的限制。两部分合起来，既不丢数据，也不把 may 升级为 proved。'),
                ],
                '选 C。参加者报告了更高的平均读书本数，但自选参加和已有差异使这项比较不能确定活动造成了多少变化。不能推出每人增加两本，也不能推出活动毫无作用。',
                '遇到“参加者比未参加者更好”，检查起点、分组方式、同一时期的其他变化和所测指标。把“看见差异”与“解释差异的原因”分开写。'),
        ],
        [contrast('The feeder jammed, so printing stopped.：文中给出因果解释', 'Printing stopped after the meeting.：只给时间先后', 'after 不单独承担 because 的因果含义。'), contrast('当前比较未证明活动造成差异', '当前比较证明活动没有任何作用', '证据不足不能被反写成效果为零。')],
        ['不要把 therefore 后的任何内容都当正确答案或已被证明的结论。', '组平均差异不等于每个人的变化，更不自动等于干预效果。', '有因果标记也要看是谁提出判断、结论覆盖谁以及语气有多强。'],
        ['事件/数据 → 文本给出的关系 → 每步证据 → 因果方向与范围。', '相关、先后、可能原因和已支持的原因分别表达。'],
        [{'text': 'Several curled sheets', 'role': '报告中的起因', 'note': '几张卷曲的纸'}, {'text': 'had jammed the paper feeder', 'role': '发生的故障', 'note': '卡住进纸器'}, {'text': 'preventing more sheets from entering', 'role': '解释后果', 'note': '使后面的纸无法进入；需连同清理耗时理解送达延迟'}],
    ),
    # 逻辑关系·对比与举例（含让步句）
    'READ-0018': guide(
        '看到 while、unlike、for example 或 although，先别急着把后面的词抄成答案。先问：谁和谁在比，比哪一点？这个例子在说明哪句话？让步承认了什么，又保留了什么判断？',
        [
            concept('对比要把双方放在同一个维度上', '甲容易携带、乙便于多人查看，是两个不同优点，不自动说明甲全面胜过乙。逐项核对速度、费用、使用条件或适用对象；不要只因出现 unlike 就把双方说成所有方面相反。'),
            concept('同一个词可能表达不同关系', 'while 可表示“而”来对比，也可表示“当……期间”。While I waited, I read the notice. 是同时发生，不是等待与阅读相互对立。关系要由句意和结构共同判断。'),
            concept('举例的功能由上下文决定', '例子可以支持一个概括、解释一个词，也可以反驳“所有情况都如此”的断言。它有时出现在概括之前。先写“这件具体事说明什么”，再看它支持谁、限制谁，不能预先规定例子总为前句主旨服务。'),
            concept('让步让两部分同时成立', 'Although the device is small, it is heavy. 同时承认“小”和“重”，不是把“小”否定掉。although 从句可前置或后置；找出主句后还要保留让步信息，并确认这句话是谁说的。'),
            concept('实例不能自动长成普遍结论', '一个实例可说明某件事发生过；一个有效反例可以推翻“无一例外”的说法，但不能证明相反说法也无一例外。看到几个成功例子，仍要保留人群、场景和限制。'),
        ],
        [
            example('纸质路线卡和语音介绍，比较的是哪些条件？',
                '''原创完整示范短文。
[1] A local history walk offered visitors a printed route card and a recorded guide on a handheld player. Both covered the same six stops. The card let a group see the whole route at once, while the recording added voices from interviews with residents.
[2] Unlike the player, the card needed no battery. However, the card could not play the interviews. Visitors using the player sometimes paused the recording to discuss a stop; visitors using the card could point to the next turning together. Neither version contained information about bus times.
[3] While the volunteer waited for a new group, she placed both versions on the table. She suggested that visitors choose according to what they wanted from the walk. The report described different uses, not a competition with one winner in every situation.
示范问题：Which comparison is supported?
A. The player is superior to the card in every possible way.
B. Both versions give the latest bus times.
C. The card shows the whole route in one view, while the recording supplies interview voices.
D. Visitors must use the player because printed information has no value.
读词提示：handheld＝手持的；route＝路线；turning＝转弯处；superior＝更优的。''',
                [
                    ('先列共同点与差别', '共同点是六个站点相同；差别包括整条路线能否一起看、有没有访谈声音、是否需要电池。不能把“有差异”读成“毫无共同点”。'),
                    ('给第一个 while 配双方和维度', '第一段把纸卡的整体路线展示与录音的访谈声音并置，while 表“而”。C 准确保留两个具体功能，没有排出全方面优劣。'),
                    ('检查 unlike 的作用范围', 'Unlike the player, the card needed no battery. 只比较电池需求；不说明纸卡在内容、外观、所有用途上都与播放器相反。A 与 D 都夸大为全面胜负。'),
                    ('把第二个 while 读成时间', 'While the volunteer waited ... 是志愿者等新团队期间摆放材料。等待和摆放同时进行，没有两种方案的对比。不能只看 while 字形就把该句归入对比证据。'),
                    ('核对共同缺项', '第二段明确两种版本都没有公交时刻信息，所以 B 与原文冲突。最后建议按需要选择，也与 D 的 must 冲突。'),
                ],
                '选 C。纸卡便于一起看整条路线，录音提供居民访谈的声音；双方有不同使用条件，没有一个在所有情况下都胜出。两个 while 分别表达对比和时间。',
                '读对比时在心里列“对象甲/对象乙/所比维度”。读到新连接词，再用实际意思判关系，不把词形当永久标签。'),
            example('例子可以挑战绝对说法，让步也可以放在句尾',
                '''原创完整示范短文。
[1] Before a community craft day, one organiser claimed, “Only digital instructions can help visitors work independently.” On the day itself, Rosa followed a large printed sequence to fold a paper box without asking for help. At another table, Ben used a sample knot attached to a card to finish his bracelet on his own.
[2] These examples challenge the claim that only digital instructions can support independent work. They do not show that cards suit everyone. Two visitors said the lettering was too small for them, and another preferred a spoken explanation. The volunteers recorded those requests for the next event.
[3] In her account of the day, the writer concluded: “The arrangement deserves another trial, although some of the cards need changes. Useful instructions can take several forms; the choice should respond to the people using them.”
示范问题：How do the examples and the final concession work together?
A. The examples prove that paper cards work for every visitor without changes.
B. The examples challenge a digital-only claim, while the conclusion supports another trial with revisions.
C. The although clause cancels the writer's support for any further trial.
D. The writer repeats the organiser's view that only digital instructions can support independent work.
读词提示：sequence＝步骤顺序；knot＝绳结；bracelet＝手链；trial＝尝试。''',
                [
                    ('先辨认绝对断言属于谁', 'Only digital instructions ... 是一位组织者活动前的说法。不能因它放在开头、又带引号，就认定作者赞同。'),
                    ('说明两个实例具体证明了什么', 'Rosa 靠印刷步骤完成纸盒，Ben 靠卡片上的绳结样品完成手链；至少这两人能借非数字说明独立操作，因此它们反驳“只有数字说明才行”的绝对断言。'),
                    ('不要把反例翻成另一条绝对规律', '这两例不能证明纸卡适合每个人。第二段的字号与口头说明需求明确给出局限。A 把有限成功扩大为所有人且不需改动，与原文冲突。'),
                    ('拆出句尾让步从句', 'The arrangement deserves another trial 是主句，支持再试；although some of the cards need changes 是后置让步从句，承认需要修改。主句在 although 前面，两层意思都保留，不能只看最后的 need changes 就判彻底反对。'),
                    ('连接例子、概括与态度', '具体例子先出现，第二段才概括它们怎样挑战旧断言，第三段给出有条件的支持。B 保留这条关系；C 把让步当取消支持，D 把被反驳的组织者观点转给作者。'),
                ],
                '选 B。两个实例推翻“只有数字说明才能帮助独立操作”，但不证明纸卡人人适用。作者支持修改后继续尝试，同时承认现有卡片要改。\n拆句：The arrangement deserves another trial / although some of the cards need changes.＝这种安排值得再试 / 尽管有些卡片需要改动。',
                '找例子前后的概括，判断它在支持、解释还是反驳。看到 although 时圈出整个从句，并给主句和让步信息分别写中文，最后检查观点归属。'),
        ],
        [contrast('while the card shows ...：在本语境中对比功能', 'while the volunteer waited ...：在本语境中交代时间', '词相同，句子承担的关系可能不同。'), contrast('值得再试，尽管部分卡片要改', '部分卡片要改，所以任何再试都不值得', '让步保留双方信息，不等于后一事实否定前一判断。')],
        ['不要把对比等同于每个方面都相反或其中一方必定全面更好。', '不要假定举例总支持前一句；它也可以作为反例，且概括可在后面。', '一个反例推翻“全部如此”，不自动证明“全部相反”。', 'although 主句的位置与说话者都要确认，不能套“后半句才是真态度”。'],
        ['对比：双方和维度；举例：支持或反驳的具体断言；让步：主从关系与共同保留的信息。', '最后把例子范围和观点归属放回全文检查。'],
        [{'text': 'The arrangement deserves another trial', 'role': '主句判断', 'note': '值得再试，作者的支持在这里'}, {'text': 'although', 'role': '让步连接', 'note': '引出仍须承认的限制'}, {'text': 'some of the cards need changes', 'role': '让步从句', 'note': '部分卡片要修改；并未撤回再试的建议'}],
    ),

    # 观点与事实的区分
    'READ-0019': guide(
        '“谁说了这句话”和“这句话能不能核实”是两个问题。报道中某人说了“这是最好的”，可以核实他有没有这样说，却不能因此把“最好”变成公认事实，更不能把他的观点自动交给作者。',
        [
            concept('先区别可核查陈述与评价建议', '“门上午九点开放”可以查记录；“这个时间最方便”涉及方便的标准与人群。数字有时出现在预测或夸张中，没有数字的事件也可核查。判断句子在做什么，比找一个标志词更可靠。'),
            concept('可核查，不等于已经查证为真', '“这座桥建于 1820 年”是可查年代的事实性陈述，但单靠含有年份，不能保证 1820 正确。阅读题通常问文章提供了什么信息；评价可靠性时还要看证据、来源和是否得到核实。'),
            concept('引述包含两层，需要分别阅读', '“负责人称活动最成功”外层是报道他作了评价，内层“最成功”仍需标准与证据。said、believes、according to 和引号能帮你分清谁负责哪层说法；作者可以引用后赞同、反对或暂不表态。'),
            concept('must、should 与数字都不是一键分类按钮', '“告示规定访客 must 登记”可核查是否有这条规定；“我认为访客 should 得到更长时间”则是建议。“明年一定来一万人”虽有数字仍是未来预测。要读完整的归属与时间。'),
            concept('一句话可以混合事实与评价', '“活动接待了十人，是最值得办的项目”前半可核查，后半是比较评价。可以分开标注，不必强行把整个句子都染成同一种。判断作者态度还要看作者自己的语言及全文，不按文体猜默认立场。'),
        ],
        [
            example('十六人到场是记录，“明年数百人”是什么？',
                '''原创完整示范短文。
[1] The minutes of a neighbourhood meeting record sixteen attendees. The meeting lasted from six until seven and ended with a plan to hold a second session in November. These details came from the sign-in sheet and the secretary's notes.
[2] At the meeting, the coordinator said, “This is the most inspiring project our street has ever had. Hundreds of people will attend next year.” No survey of future attendance was presented. The minutes record the statement without treating the prediction as an attendance count.
[3] In a short report, the writer welcomed the chance for neighbours to meet but said it was too early to rank the project above every earlier event. She suggested judging future sessions by what participants actually did, not only by the coordinator's hopes.
示范问题：Which statement best distinguishes the information?
A. Hundreds have already attended, because the coordinator gave a number.
B. The attendance of sixteen is recorded; the claim about hundreds next year is a prediction.
C. The writer agrees that this is unquestionably the street's best-ever project.
D. The one-hour meeting cannot be described factually because no opinion word appears.
读词提示：minutes＝会议记录；attendee＝到场者；coordinator＝协调人；prediction＝预测。''',
                [
                    ('先追踪两组数字的时间与来源', '十六对应已发生会议的签到与记录；数百对应协调人对明年的话。一个是过去到场记录，一个是未来预测，不能因为都含数字就同类处理。'),
                    ('分开引述的外层与内层', '会议记录可以报告“协调人说会来数百人”；这不证明明年一定来这么多。外层的发言事件与内层预测不能互相替代。'),
                    ('核验作者是否赞同评价', 'writer welcomed the chance 表示欢迎见面机会；but ... too early to rank 表示不愿现在认定优于所有旧活动。C 把协调人的最强评价转给作者，与这一限制冲突。'),
                    ('解释其余两项怎样错位', 'A 把将来 will attend 改成已经 have attended，属于时间偷换；D 反而把没有观点词当成不能陈述事实的理由。六点到七点可由记录核对，是否有评价词不影响它是时间陈述。'),
                    ('保留文章能支持的强度', 'B 准确区分已记录人数与预测。我们可说“本文记录了十六人”，不必假装自己额外查看过真实签到表；这里所有材料都是原创情境。'),
                ],
                '选 B。十六人是文章报告的到场记录，明年数百人是协调人的预测；“最鼓舞人心”也是他的评价，作者只作有限度肯定，没有全盘认同。',
                '给数字各配三个标签：何时、谁提供、记录还是预测。给评价词配一个说话人，防止把“引用”自动读成“作者认同”。'),
            example('句子里有 must，就一定只是观点吗？',
                '''原创完整示范短文。
[1] A notice at the community tool room says, “Borrowers must return a tool within three days.” The same notice gives the desk's opening hours. A volunteer, Ken, tells the reporter, “Three days is the fairest possible rule for everyone.”
[2] The reporter checks the current notice and confirms that the three-day rule is printed there. She does not call it the fairest rule. In her article she writes, “I think a longer loan could help people who can only work on a project at the weekend. The room should ask users about this before deciding.”
[3] No change has yet been approved. The article ends by telling borrowers to follow the current rule while the proposed change is discussed. Reporting what the rule says and recommending a different rule are separate actions.
示范问题：Which reading is accurate?
A. The current notice requires a three-day return; the reporter suggests discussing a longer period.
B. Because the notice contains must, it provides no checkable information about the current rule.
C. The reporter endorses Ken's claim that three days is fairest for every borrower.
D. The room has already replaced the rule with an unlimited loan period.
读词提示：borrower＝借用者；fair＝公平的；loan period＝借用期；approve＝批准；endorse＝赞同。''',
                [
                    ('核查第一层：现行告示写了什么', 'must 在引号内表达借用规定。外层陈述“告示写有三天内归还”可以核查，且第二段说记者已查看。它不是记者单凭喜好提出的建议。'),
                    ('区分规定内容与公平评价', 'Ken 说 fairest ... for everyone，这是关于公平程度的评价，需要解释标准与人群；有明确规定不自动证明它对每个人最公平。'),
                    ('追踪作者自己的建议', 'I think ... could help 和 should ask 是记者的建议及可能收益。她希望讨论更长借用期，没有确认这已实施，也没有保证一定帮助所有人。'),
                    ('逐项排除关系偷换', 'B 只看 must 就否认可核查的规则报道；C 把 Ken 的最公平评价交给记者；D 把尚在讨论的较长期限变成已经实行的无限期。三项分别错在句子层次、归属、时间与程度。'),
                    ('把同时成立的信息合起来', '现行三天规定仍在，记者建议讨论修改，两者可以同时为真。A 同时保留它们，不把遵守当前规则误读成赞同它永远最佳。'),
                ],
                '选 A。可核查的报道是“当前告示要求三天内归还”；Ken 的“对所有人最公平”是评价；记者建议询问使用者、讨论更长借期，修改尚未获批。',
                '碰到 must/should，先问是在转述一条现行规定、提出建议，还是作推测。再标出谁说的、有没有生效，避免用一个词替代整句判断。'),
        ],
        [contrast('The notice says borrowers must return tools within three days.：可核查告示内容', 'Three days is the fairest rule for everyone.：对公平的评价', '描述规则的存在与评价规则是否最好，是不同层次。'), contrast('报道某人说“明年会有数百人”', '证明明年实际有数百人到场', '可核查发言不等于验证发言中的预测。')],
        ['数字、时间、must、should、I think 都是线索，不能独自决定句子类型或真伪。', '不要把作者引用的人物观点算作作者自己的立场。', '没有证明一个事实性陈述为真，不等于它只是个人审美；它可能需要核查，也可能本身为假。', '一句话里事实与观点可混合，必要时拆成两层分别读。'],
        ['句子在陈述、评价、预测还是建议 → 谁说的 → 有什么可核查依据。', '区分“文中这样报告”“现实中已独立核实”和“某人认为应该如此”。'],
        [{'text': 'The coordinator said', 'role': '发言归属', 'note': '协调人作了下面这段发言'}, {'text': 'Hundreds of people', 'role': '预测的人数', 'note': '数字出现不自动成为已发生记录'}, {'text': 'will attend next year', 'role': '未来预测', 'note': '不是当前到场人数，也不自动是作者判断'}],
    ),
}


for _guide in CONTEXT_READING_GUIDES.values():
    _guide['human_reviewed'] = False
    _guide['source'] = '原创语境、阅读短文与分步示范；诊断数字为教学设定；所列一手资料仅支持对应原则，未经独立教师审校。'
del _guide


CONTEXT_READING_SOURCES = [
    {
        'title': 'Cambridge Dictionary · Otherwise',
        'url': 'https://dictionary.cambridge.org/us/dictionary/english/otherwise',
        'scope': 'FILL-0012：otherwise 可以在命令或建议后表达不照做的后果，该词条也示范逗号连接；不能从 however 的标点规则推出 otherwise 必须用分号或句号。服装标签示例原创。',
    },
    {
        'title': 'Cambridge English Grammar Today · Conjunctions',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/conjunctions',
        'scope': 'FILL-0012：并列、从属连接与 linking adjuncts 的结构区别。连接词比较和服装/展架语境均原创，不把本例候选词限制推广为所有可用表达。',
    },
    {
        'title': 'Purdue OWL · Extended Rules for Commas',
        'url': 'https://owl.purdue.edu/owl/general_writing/punctuation/commas/extended_rules_for_commas.html',
        'scope': 'FILL-0012：独立分句使用并列连词与逗号的连接方式、避免逗号硬接；不声称 but/yet 不能出现在句首。',
    },
    {
        'title': 'Purdue OWL · Making Subjects and Verbs Agree',
        'url': 'https://owl.purdue.edu/owl/general_writing/grammar/subject_verb_agreement.html',
        'scope': 'FILL-0013、FILL-0014：主语和谓语之间的介词短语、with/together with 等不接管主语的数。只引用这些相应规则，不推广该页集合名词的概括。',
    },
    {
        'title': 'George Mason University Writing Center · Subject-Verb Agreement',
        'url': 'https://writingcenter.gmu.edu/writing-resources/grammar-style/subject-verb-agreement',
        'scope': 'FILL-0013、FILL-0014：动名词短语整体作主语时的单数配合；checking/reading 等完整示范句与学习记录原创。',
    },
    {
        'title': 'Harvard College Writing Center · Thesis',
        'url': 'https://writingcenter.fas.harvard.edu/thesis',
        'scope': 'READ-0007：中心内容的范围应能由证据支撑这一基础原则；不是该站对阅读标题题的考试规则。标题比较方法、全文与所有选项为本课程原创演示。',
    },
    {
        'title': 'Australian Bureau of Statistics · Correlation and causation',
        'url': 'https://www.abs.gov.au/statistics/understanding-statistics/statistical-terms-and-concepts/correlation-and-causation',
        'scope': 'READ-0016：相关不自动证明因果、其他因素可解释关联。打印与读书活动均为原创情境；不借用该站数据，不计算相关系数或声称进行真实实验。',
    },
    {
        'title': "British Council · Contrasting ideas: 'although', 'despite' and others",
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/contrasting-ideas-although-despite-others',
        'scope': 'READ-0018：让步承认预期落差，although 从句可以前置或后置。对比、反例、观点归属的完整短文和推理原创，不预定作者态度位于后半句。',
    },
    {
        'title': 'Open University OpenLearn · Facts and opinions',
        'url': 'https://www.open.edu/openlearn/mod/oucontent/view.php?id=80830&section=5.2',
        'scope': 'READ-0019：事实与评价可混合，观点需结合内容辨认。会议、告示、引述分层与作者建议均为原创示范；不沿用来源的练习、时间安排或产品例子。',
    },
]
