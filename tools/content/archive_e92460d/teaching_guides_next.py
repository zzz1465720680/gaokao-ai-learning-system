"""Twelve original explain-first guides for existing English lesson IDs.

Listening dialogues below are text-only demonstrations, not audio resources or
completed listening practice. Rules are checked against the linked primary
references; the original teaching material has not had independent teacher review.
"""

from .teaching_guides import concept, example, contrast, guide


NEXT_GUIDES = {
    # 冠词 a / an / the
    'GRAM-0301': guide(
        '冠词先回答一个小问题：读者知道我说的是哪一个吗？再检查名词能不能数、是单数还是复数，最后才决定 a、an、the 或不加冠词。',
        [
            concept('先看名词与已有的限定词', '普通用法中，可数名词单数通常需要限定词，如 a ticket、the ticket、my ticket。my、this 等已承担限定工作时，不再写 a my ticket。复数和不可数名词泛指一类时常不加冠词，如 Trees need water.；特指某一批仍可以用 the。'),
            concept('a/an：其中一个；the：能识别是哪一个', '首次引入一个尚不确定的对象常用 a/an；再次提到同一个对象常用 the。但“首次/再次”只是线索：两人已经知道哪扇门，第一次说 Please close the door. 也用 the；后来提到另一个对象，仍可以用 a。'),
            concept('a 还是 an，听紧跟着的声音', '看的是冠词后紧接词语的第一个音，不只看名词首字母。a one-day ticket 中 one 以 /w/ 起音；an online map 中 online 以元音起音。加入形容词后要重新判断，如 a map 与 an accurate map。'),
            concept('零冠词也有明确的意思', 'Information can be useful. 泛指信息，用不可数名词且不加冠词；the information in this email 指这封邮件里的具体信息。不是“不可数就永远不能用 the”，也不是“空格在名词前就一定填冠词”。'),
        ],
        [
            example('一个票种与同一份地图', '原创情境：I bought ___ one-day ticket and downloaded ___ online map. ___ map showed a route through the old town.\n三个空分别用 a、an 还是 the？', [
                ('确定首次引入的对象', 'ticket 和 map 都是可数单数，此处分别引入一张票和一份地图，没有预先确定是哪一个，所以前两空先考虑 a/an。'),
                ('用实际发音区分', 'one-day 的开头是辅音 /w/，用 a；online 的开头是元音，用 an，不能看到 one 的字母 o 就选 an。'),
                ('追踪第二次提到的对象', '末句继续说明刚下载的那份地图，读者已能识别，因此用 The；它不是又引入一份新地图。'),
            ], 'I bought a one-day ticket and downloaded an online map. The map showed a route through the old town.\n依次为 a、an、The。', '先判断“哪一个”，再处理 a/an 的发音；不要让单词首字母代替句意判断。'),
            example('为什么 information 不填 a？', '原创情境：We need ___ useful diagram for our display. We also need ___ information about local birds. Please put ___ diagram beside the title.\n用 a、an、the 或“零冠词”补全。', [
                ('检查可数性与泛指', 'diagram 是可数单数，表示需要一张图；information 在此为不可数名词，泛指所需的信息，不能写 an information。'),
                ('检查紧邻发音', 'useful 以辅音 /j/ 起音，因此第一空是 a useful diagram，不是 an useful diagram。'),
                ('识别回指与不填的理由', '末句的 diagram 就是前面所需的图，用 the；第二空零冠词，是因为这里把 information 作为未特指的不可数内容，而不是漏写。'),
            ], 'We need a useful diagram for our display. We also need information about local birds. Please put the diagram beside the title.\n依次为 a、零冠词、the。', '若要数“几条信息”，可用 pieces of information；若已有语境能识别一组信息，可用 the information，须随语境改变。'),
        ],
        [
            contrast('I need a key.：需要一把尚未确定的钥匙', 'Where is the key to this cupboard?：问可识别的那把钥匙', 'the 不以“前面已经出现过这个词”为唯一条件。'),
            contrast('Birds need water.：泛指鸟和水', 'The birds in this enclosure need fresh water.：特指这一区域的鸟', '复数、不可数不等于禁止用 the；看是否特指。'),
        ],
        ['不要把“第一次一律 a，第二次一律 the”当成绝对规则。', 'a/an 由紧接的声音决定，形容词和数字表达也会影响选择。', '有 my、this 等限定词时检查是否重复；固定表达则结合具体意义学习。'],
        ['名词可数性与单复数 → 已有的限定词 → 是否可识别 → a/an 的发音。', '每次用中文说明“一个什么”或“哪一个什么”，再核对形式。'],
    ),

    # 代词指代与 it 用法
    'GRAM-0302': guide(
        'it 有时指一个东西，有时只是替长长的内容先占住位置。先查它在句子里做什么，再决定要不要往前找名词。',
        [
            concept('指代对象与句中位置一起检查', '代词若代替具体人或物，先确定对象，再看是主语、宾语还是所属关系。they 作主语，them 作宾语；their 后通常接名词。it 的主格宾格形式相同，但 its 表“它的”。指代人时还可能用单数 they，不能把 they 永久等同于多个对象。'),
            concept('形式主语：先用 it，后说评价的事', 'It is useful to draw a plan. 中被评价的是 to draw a plan 这件事，it 先占主语位置，并非指前文某张图。天气、钟点等表达也会用无具体名词所指的 it，如 It is windy.，但不要把这类 it 全叫成同一种形式主语结构。'),
            concept('形式宾语：把长内容放到后面', '在 find/consider it + 形容词 + to do 这样的结构中，it 先占宾语位置，形容词评价后面的行动。I find it useful to check the address. 评价的是核对地址，不是某个物品；不能直接删掉 it。'),
            concept('its、it’s 与 itself 分工不同', 'its cover 表所属；it’s 常是 it is 或 it has 的缩写；itself 常表示动作回到同一对象或强调对象本身。不能因为中文都能含“它”，就在同一空里随意互换。'),
        ],
        [
            example('一台机器和两块电池，分别怎么代？', '原创情境：The recorder comes with two batteries. Keep ___ dry. Each battery has ___ own label.\n第一空指两块电池；第二空表达“每块电池自己的标签”。', [
                ('先锁定对象', '题目明确第一空指 two batteries，为复数；不能改指单数 recorder。第二句 each battery 把两块中的每一块分别拿出来说。'),
                ('再看句中位置', 'Keep 后是动作作用的宾语，所以用 them，不用主格 they；label 前需要所属限定，所以用 its。'),
                ('排除形似表达', 'it’s own label 展开为 it is/has own label，结构不成立；their 会偏离 each battery 在本句采用的单数物品表述。'),
            ], 'Keep them dry. Each battery has its own label.\nthem 是宾格复数；its 表示每块电池“自己的”。', '先写出代词替代的完整名词短语，再标出主语、宾语或所属位置；两步都符合才算填对。'),
            example('两个 it 都没有“最近的物品”可指', '原创情境：It is helpful to mark the entrance on a sketch. I also find it easier to explain the route with a sketch.\n说明两个 it 各在做什么。', [
                ('找到第一句真正评价的事', 'helpful 评价“在草图上标出入口”这件事。句首 it 是形式主语，后面 to mark ... 给出内容。'),
                ('拆第二句的宾语结构', 'I find + it + easier + to explain ...；it 是形式宾语，easier 是宾语补足语，后面的不定式说明更容易做的事。'),
                ('验证不能机械向前找名词', '第二个 it 不等于 entrance 或 sketch；若误代为入口，就把“更容易解释路线”读成“入口更容易”，改变了结构和意思。'),
            ], '第一句 it 作形式主语；第二句 it 作形式宾语。两句分别评价“标入口有帮助”和“用草图解释路线更容易”。', '先区分指代 it、形式位置的 it 和天气时间表达中的 it；不是每见 it 都必须匹配最近的单数名词。'),
        ],
        [
            contrast('The sensor has lost its cover.：its 后接名词', 'It’s still working.：it’s = it is', '检查能否展开为 it is/it has，别凭撇号外形判断。'),
            contrast('I checked the sketch and kept it.：it 指草图', 'I found it useful to draw a sketch.：it 先占宾语位置', '相同单词要按所在结构判断功能。'),
        ],
        ['不要只按最近名词决定所指，也不要忽略主格宾格。', '指代同一物品的 it 与表示同类另一个的 one 不能机械互换。', '形式宾语结构不能因汉语里不用“它”就漏掉 it。'],
        ['先判 it 的功能，再确定指代对象或后置内容。', '代词填空同时检查对象、数、格、所属关系与整个结构。'],
    ),

    # 介词与介词短语
    'GRAM-0304': guide(
        '介词不是孤立的小词，它把时间、地点、对象或方式连接起来。要把整段关系读懂，再检查搭配与后面的结构，不能只靠中文“在”选一个词。',
        [
            concept('关系意义与固定搭配要同时看', 'at the entrance 把入口看作一个位置点；inside the building 强调建筑内部；depend on 则要检查动词搭配。不同介词有时都通顺但意思不同，如 walk to the bridge 表示走到桥边，walk across the bridge 表示穿过桥面到另一边。不能把所有介词空都当成唯一的固定搭配。'),
            concept('后面常接名词、宾格代词或 -ing', 'without a map、with her、before leaving 都构成介词短语。不要把这个常见模式夸大成“介词绝不接从句”：talk about what happened 中 about 后可以接 what 引导的内容。具体结构须具体核对。'),
            concept('by、before、until 的时间边界不同', '交件 by 4 p.m. 是最迟四点，四点完成也在边界内；before 4 p.m. 要早于四点；stay until 4 p.m. 是停留持续到四点。日期只给到某一天时，实际几点截止还要看上下文，不能擅自补成零点或下班时间。'),
            concept('相近中文，英语结构可能不同', 'despite 常接名词或 -ing，although 常接主语加谓语的从句。despite the fact that ... 也成立，因为先接的是 the fact。to 既可能是介词，也可能是不定式标记：look forward to meeting 中用 -ing，plan to meet 中用原形。'),
        ],
        [
            example('把三个时间关系画清楚', '原创通知：Upload your design by 4 p.m. Leave the room before 5 p.m. A helper will stay until 5 p.m.\n问题：四点整上传是否符合第一条？五点整才离开是否符合第二条？助手的安排是什么？', [
                ('识别完成动作的最后时点', 'Upload ... by 4 p.m. 设置的是最晚完成时间。按这条文字本身，四点整上传不晚于四点，符合要求；若另有系统规则仍需另外核对。'),
                ('区分严格早于', 'Leave ... before 5 p.m. 要求在五点到来以前已经离开，不能改写为“最迟五点走”而认为五点整仍符合。'),
                ('识别持续状态', 'stay until 5 p.m. 描述助手会留到五点；它不是“助手必须在五点以前到达”，也没有指定精确的离开秒数。'),
            ], '第一条允许最迟四点完成；第二条要求早于五点离开；第三条说助手留到五点。by、before、until 不能在这里任意互换。', '遇到时间题先问：这是“最晚完成”“严格早于”，还是“持续到”？同时给时间数字标上对应的动作。'),
            example('同一个让步意思，换连接方式也要换结构', '原创句：Although the path was muddy, the walkers reached the hut.\n改用 despite 表达同样意思，并解释两种写法。', [
                ('先读逻辑而不急着换词', '小路泥泞本来会让行走更难，但步行者仍到了小屋。这里是让步，不是泥泞导致到达。'),
                ('看原结构', 'although 后是 the path was muddy，包含主语和谓语的完整从句。不能只把 although 换成 despite 后原样照搬。'),
                ('为 despite 配合适的后项', '可把情况概括成名词短语 the muddy path；也可保留事实内容，写 despite the fact that the path was muddy。两种写法都保留让步关系。'),
            ], 'Despite the muddy path, the walkers reached the hut.\n或：Despite the fact that the path was muddy, the walkers reached the hut.', '不要写 despite of，也不要套用“所有介词后都禁止任何从句”。先认具体介词，再检查补足它的结构。'),
        ],
        [
            contrast('by noon：最迟中午完成', 'before noon：在中午以前完成', 'by 包含规定时点，before 要早于该时点。'),
            contrast('travel by train：说明交通方式', 'leave a bag on the train：说明物品在车上', '同一个 train 可进入不同关系，介词选择同时受意义和表达习惯约束。'),
        ],
        ['不能因中文同为“在”就认定 in、on、at 可以任意替换。', '语境不足时可能不止一个介词合理，要说明不同意思，不制造唯一答案。', '介词可以在某些疑问句、关系从句中后置，如 the desk I sat at；不要认定后面必须紧跟名词。'],
        ['确定关系 → 核对搭配 → 检查介词后结构 → 回读完整意思。', '时间边界、让步逻辑和交通方式都要结合动作理解。'],
    ),

    # 指代关系
    'READ-0002': guide(
        '代词像文章里的指路牌。它可能指前面的一个名词，也可能把一整件事打包带到下一句。先列候选，再把候选放回去读，不要只抓最近的词。',
        [
            concept('先分“一个对象”还是“一段情况”', 'they、them 常指多个对象；this、that 可以概括一件事或一项安排。This problem 中的 problem 还给出了类别线索：应回找什么出了问题，而不是随便找一个单数名词。'),
            concept('数与语义要共同匹配', '复数关系能排除部分候选，但几个复数同时出现时，还要看后面的动作是谁能够做、性质在描述谁。谈人的 they 也可能用于单数指代，因此不能只靠词形做机械排除。'),
            concept('把完整候选代回，不只换一个词', '若 This 指一次改动，要代回“某人改变了某项安排”这件事。把代词换成候选后，检查本句动作和上下句因果是否仍然成立。'),
            concept('承认文本可能真的有歧义', 'Kai told Min that he had lost the card. 单凭这一句未必能确定 he 指谁。应寻找后续证据；没有证据就说明不明确，不把“最近原则”冒充可靠规则。'),
        ],
        [
            example('最近的复数不是答案', '原创短文：The beekeepers placed several wooden boxes near the trees. They then put on protective gloves before opening the boxes.\n问题：They 指谁？', [
                ('列出候选', '上文出现 beekeepers、boxes 和 trees，都是复数，单复数本身无法选出唯一答案；最近的词是 trees。'),
                ('检查下一句动作', 'put on protective gloves 是戴防护手套，before opening the boxes 是打开箱子前的准备。两个动作都适用于养蜂人，不适用于树或木箱。'),
                ('代回并读通场景', 'The beekeepers then put on protective gloves ... 交代同一群人先摆箱子再防护，事件顺序连贯。'),
            ], 'They 指 the beekeepers，即养蜂人。决定证据是后句动作与对象匹配，不是名词的距离。', '多个复数都合形式时，问“谁能做这个动作、谁具有这个性质”，再核对整段事件。'),
            example('This 打包了哪一件事？', '原创短文：The lift stopped working during the move. This forced the volunteers to carry the boxes up three flights of stairs. Repairs began the next morning.\n问题：This 指什么？', [
                ('找出前句的核心事件', '主干是 the lift stopped working，即电梯停止工作；during the move 只是事件发生的背景。'),
                ('用结果反查原因', '后句说志愿者被迫走楼梯搬箱子，造成这一后果的是电梯故障，而不是笼统的“搬家”或第二天维修。'),
                ('代回完整内容', 'The fact that the lift stopped working forced ...，因果成立。若仅代成“电梯”就漏掉导致后果的故障状态。'),
            ], 'This 指搬运过程中电梯停止工作这件事。它概括前句的事件，而非单指 lift 这个物体。', '看到 This caused/forced/meant ...，优先检查前文是否有一个事件或情况；仍要靠语义验证，不能见到 This 就一律选整段。'),
        ],
        [
            contrast('They 指一组可追踪的对象', 'This 可以概括刚说过的一项事件', '先判断指代层级，再找候选范围。'),
            contrast('最近名词与数相配：只是候选', '代回后动作、性质、因果都连贯：才有支持', '位置是线索，语义与篇章联系才决定选择。'),
        ],
        ['不要只写“往前找”；要写明所指的完整对象或事件。', '天气或形式位置中的 it 未必有具体先行名词。', '没有足够证据的含混句不能强行给唯一所指，后文也可能补充说明。'],
        ['判指代层级 → 列候选 → 数与语义筛选 → 代回整段。', '答案要保留必要动作，避免把整件事缩成一个物体。'],
    ),

    # 同义替换识别
    'READ-0003': guide(
        '同义替换不一定换几个同义词，也可能换主被动、词性或数字说法。真正不变的应该是事实、范围和把握程度。词长得像不像，只能排在后面。',
        [
            concept('保持不变的是命题，不是字面', '把原句拆成谁、做什么、对谁、何时、条件和范围。主动换被动时，施事与受事不能颠倒；名词换动词时，原因或动作的关系不能消失。'),
            concept('数据改写要保留基数与单位', '18 out of 24 可以改成 three quarters，但不能只看到人数增加就推出大家更喜欢某事。数量事实与喜爱程度、动机、因果是不同结论；需要各自的证据。'),
            concept('可能、部分与必须都不是装饰', 'may/could 表可能，some 限定一部分，only 限制范围。改成 will、all、must 会改变承诺强度；“帮助”也不自动等于“完全解决”。'),
            concept('正确项可以复用原词，也可以换词', '原词重复既不保证正确，也不构成排除理由。先比较事实与限定；不因选项看起来“改写得高级”就额外加分。'),
        ],
        [
            example('分数改写与无根据的结论', '原创短文：Of the 24 damaged chairs, the workshop repaired 18. The remaining six could not be repaired safely.\n问题：哪项准确？\nA. Three quarters of the damaged chairs were repaired.\nB. Eighteen new chairs were bought.\nC. Every damaged chair was made safe to use.', [
                ('把原事实列清', '总数为 24 把损坏的椅子，其中修好了 18 把；剩余 6 把无法安全修好。repair 是修理，不是购买。'),
                ('核对数字与动作改写', '18/24 = 3/4，A 的 three quarters 保留比例；were repaired 只是被动表达，修好的对象仍是这些椅子。'),
                ('指出其余项改动了什么', 'B 把修旧椅子改成买新椅子；C 的 Every 抹掉了无法安全修好的六把。两项都不是同义替换。'),
            ], '选 A：损坏椅子中的四分之三被修好了。', '数字可换表达，结论不能升级。修理数量并不证明使用者更满意或工作坊最受欢迎。'),
            example('一句改写怎样保留“可能帮助部分人”？', '原创短文：Allowing a longer lunch break may help some students concentrate better in the afternoon. The head teacher wants more evidence before changing the timetable.\n比较：A. A longer break could improve afternoon concentration for some students. B. A longer break will improve every student’s performance.', [
                ('提取原句的边界', '对象是 some students；结果是 concentrate better in the afternoon；把握程度是 may；校长仍在等待证据，尚未据此改课表。'),
                ('逐项对应 A', 'could 与此处 may 都保留可能性；improve ... concentration 对应更专注；for some students 保留对象范围；afternoon 保留时间。'),
                ('检查 B 的三次扩大', 'will 把可能改成确定，every 把部分改成全部，performance 又把专注扩大到整体表现；这些都没有原文支持。'),
            ], 'A 是有证据的改写；B 超过原文的程度和范围。也不能推出课表已经改变。', '把原文中的可能词、范围词和时间条件圈出来，要求改写逐项“带走”，而不是只保留中心名词。'),
        ],
        [
            contrast('The committee approved the plan. ↔ The plan was approved by the committee.', 'The plan approved the committee.：施事与受事颠倒', '句式可换，谁对谁做什么不能换。'),
            contrast('some → a number of：在合适语境中保留部分范围', 'some → all：把范围扩大', '同义对应要在本句成立，不能做永远可互换的词对。'),
        ],
        ['不得从人数增长直接推出喜欢、满意或因果，除非文本另有证据。', '否定、例外、时间和条件要保留，不只比较正面内容词。', '同义词也有语境差异，不能把词表替换当成最终证明。'],
        ['先拆事实和限定，再对齐词义、句式与数字。', '能说出某选项具体改了哪一项，才是真正完成核验。'],
    ),

    # 词义理解与词义猜测
    'READ-0008': guide(
        '遇到生词先不追求一本词典的全部解释，只找它在这句话里承担的意思。上下文给的是证据，词根和熟悉的第一词义只能帮忙提出猜想。',
        [
            concept('先确定词性与所在结构', '看目标词是在说明名词、充当动作，还是描述动作方式。选项若词义大致相关却放不进原结构，也不能直接选。先划清一个词还是一个短语，避免只猜其中一半。'),
            concept('利用附近的解释与具体行为', 'or、that is 等有时提供解释，例子则展示这个词会表现为哪些行为。or 也可能只是并列选择，不能见到它就认定后文一定是定义。'),
            concept('对比与因果只能约束合理范围', '与“不愿改变”对比，可能是在说愿意调整；但不像某种性格，不等于必然是最极端的反面。因果线索也要先确认谁造成什么，再估计所需意思。'),
            concept('代回整句，并用后文再试一次', '把候选中文或英文释义代回目标位置，检查词性、搭配和整段意思。熟词生义尤其要这样做；若证据只够推出大意，就不要编造精确词典定义。'),
        ],
        [
            example('用解释和行为理解 resilient', '原创短文：The seedlings were resilient: after the strong wind bent their stems, most stood upright again within a day and continued to grow.\n问题：resilient 在这里最接近哪项？A. Able to recover after difficulty. B. Unable to grow. C. Always protected from wind.', [
                ('找词性与解释范围', 'resilient 在 were 后描述 seedlings 的性质，冒号后给出了这一性质的表现。'),
                ('收集具体证据', '风曾把茎吹弯，但多数幼苗一天内重新挺立并继续生长。这里既有受影响，也有恢复，不是从未遇到风。'),
                ('代入并排除过度释义', '“能在困难后恢复”能解释后续行为，对应 A；B 与 continued to grow 相反；C 把恢复能力误改成一直受保护。'),
            ], '选 A。此处 resilient 指受影响后有恢复能力；本段不保证每一株幼苗都毫无损伤。', '遇到植物、材料或人的同一形容词，要让具体行为确定本段含义，而不是机械搬同一个中文标签。'),
            example('熟悉的 charge 不一定是收费', '原创短文：The tablet would not start because its battery had no charge left. After being connected to the charger for a while, it worked again.\n问题：charge 在第一句中是什么意思？', [
                ('先看局部搭配', 'battery had no charge left 把 charge 放在电池还剩什么的结构中，可能是在说电量，不能只凭熟悉词义译成收费。'),
                ('读出原因与结果', '设备无法启动是因为电池没有它；接上 charger 一会儿后恢复工作，这一因果链支持电量。'),
                ('代入检验整段', '“电池没有剩余电量”与充电后恢复相连；“没有费用”或“没有指控”都不能解释这一情境。'),
            ], 'charge 在这里指电池的电量。整段说明电池电量耗尽后，通过充电使设备恢复工作。', '猜熟词生义时，同时用名词搭配与后续事件检验；不要把一个词在此处的意义推广到所有语境。'),
        ],
        [
            contrast('根据冒号后的行为缩小词义', '根据自己喜欢的中文译法反过来编解释', '证据应先于结论。'),
            contrast('Unlike ... 提示存在某种差异', 'Unlike ... 不保证两者处于最极端的两端', '对比给方向，具体强度仍由上下文决定。'),
        ],
        ['词根和词缀不能凌驾于实际句意之上。', '四类常见线索是工具，不是每篇都必须按固定顺序出现的流程。', '猜词成功只说明读懂了当前用法；在原句中复述即可，不另立脱离语境的背词任务。'],
        ['圈目标结构 → 收集解释、例子或逻辑线索 → 提出词义 → 代回核验。', '保留句中范围和强度，不把“能恢复”夸成“永不受损”。'],
    ),

    # 作者态度
    'READ-0014': guide(
        '判断作者态度，先确定“是谁对什么的态度”。引号里很激动的人不一定是作者；作者提到一个优点，也不等于赞成所有相关方案。',
        [
            concept('先把声音和对象分开', '作者自己的评价、受访者的话和研究者结论可能并存。题目若问作者对扩大试点的态度，就不能拿受访者对现有设备的赞美直接作答。先在句旁标出谁在说、评价什么。'),
            concept('同时寻找支持与保留', 'useful、promising 等可能表达肯定，costly、limited 等可能提出问题。但词的作用要随句子看：not useful 是否定；别人说 useful 不等于作者赞同。把所有相关证据整合再定方向。'),
            concept('态度还包含程度与条件', '“值得继续试验，但暂不能推广”是对进一步尝试的有条件支持，对立即推广则可能持保留态度。不要把 cautious 简化为毫无立场，也不要把怀疑与全盘否定混为一谈。'),
            concept('没有评价证据时不要替作者表态', '中性报道可以陈述不同意见而不选边；客观写法不是仅凭科普题材判定的。作者愿意写某个主题，也不自动证明赞同、反对或不可能冷淡。'),
        ],
        [
            example('支持小规模继续试验，不等于支持全面铺开', '原创短文：The school’s shared-tool scheme has reduced duplicate purchases in two classes. This is a useful start. However, lost items still create work for teachers. The scheme deserves another small trial before the school decides whether to extend it to every class.\n问题：作者怎样看待目前的方案及下一步？', [
                ('锁定作者自己的评价', 'This is a useful start 与 deserves another small trial 是叙述者明确给出的判断，均肯定已有尝试的价值。'),
                ('收集保留条件', 'lost items create work 说明仍有管理成本；another small trial 与 before ... every class 表明不直接支持全面推广。'),
                ('选有同样边界的概括', '可概括为“支持继续小规模测试，但对全面推广保持谨慎”。“已经证明适合所有班级”或“应立即放弃”都与证据冲突。'),
            ], '作者有保留地肯定现有尝试，支持再做小规模试验，尚未主张推广到所有班级。', '态度的对象必须精确：对试验的支持与对全面实施的谨慎可以同时成立。'),
            example('被引用的热情，不能算成作者的立场', '原创短文：“The new bus route is a wonderful change,” said shop owner Ava. A nearby resident worried about the extra traffic. The council will publish passenger figures next month. Until those figures are available, it is too early to judge whether the route has achieved its main aim.\n问题：作者对线路是否实现主要目标持什么态度？', [
                ('区分三种声音', 'wonderful 是店主 Ava 的评价；担心交通的是居民；末句判断“现在还太早”才是作者在这段给出的结论。'),
                ('确认作者缺的证据', '客流数据下个月才公布，作者因此暂缓判断成效。这不等于作者已经认为线路失败。'),
                ('把强度与对象写准确', '对“是否实现目标”应概括为谨慎、等待证据；不能用 Ava 的热情填“非常赞成”，也不能用居民的忧虑填“强烈反对”。'),
            ], '作者暂不下结论，认为需要等客流数据再判断线路是否达成目标。', '写下“谁说了这个评价词”，再看作者有没有承接、反驳或保留；引述不是自动背书。'),
        ],
        [
            contrast('Promising, but it needs further testing.：肯定潜力并提出条件', 'It has no value and should be abandoned.：明确否定', '有保留的肯定不是否定，程度不能随意升级。'),
            contrast('受访者说 wonderful', '作者说 evidence is still needed', '不同声音可表达不同态度，按题目指定的人物作答。'),
        ],
        ['不能凭文章体裁或“作者写了文章”排除某个态度词。', 'but 前后的相关评价都要读，不把最后半句当唯一证据。', '选项若只给近义态度标签，仍需比较对象、程度和支持证据。'],
        ['人物与对象 → 评价证据 → 保留条件与强度 → 全段核对。', '先用一句中文准确说明立场，再匹配英文态度词。'],
    ),

    # 七选五·逻辑衔接三步判定
    'READ-0020': guide(
        '七选五的空句要接得住前面，也带得动后面。先想这里缺什么功能，再检查词语和指代；只和前一句“话题相同”还不够。',
        [
            concept('逻辑：空句在做什么工作', '先读必要的前后文，判断空句是在给理由、补例子、提出问题、转向另一面，还是总结。没有 however 也可能转折；therefore 后的结果或结论必须得到前文原因或理由的支持，不是贴一个连接词就算连上。'),
            concept('词汇：追踪同一条内容线', '原词、近义词、上位类别都可能把话题连接起来，例如 tools 可概括前面的 scissors and rulers。词汇呼应只是支持证据；一个选项把原词全部重复，也可能写错了行为或方向。'),
            concept('指代：让代词找到合适对象', 'this、they、such a change 等需要能从篇章中识别所指。通常先查空前，必要时结合前段和后文，不限定只能指最近名词。单复数与语义都要合；this 也可概括前面的安排。'),
            concept('两侧验证后还要通读全篇', '把候选放回，分别说清它怎样接上前句、怎样引出后句。局部可读后，再核对段落主线及其他空。实际题目若规定选项只用一次，须遵守，但不能仅靠剩余项硬塞。'),
        ],
        [
            example('有关键词，也可能接不上后句', '原创片段：The science club needs a way to share equipment fairly. ____. Members can then see who is using each item and when it will be free.\nA. Keep a shared booking sheet beside the equipment cupboard.\nB. Buy the brightest cupboard for the room.\nC. Some members prefer to work at home.', [
                ('先预测空句功能', '前句提出公平共享设备的需要，后句描述“成员因此能看到谁在用、何时可用”。空处应提供能产生这种信息的具体办法。'),
                ('核对词汇与因果', 'A 的 booking sheet 是预约记录，能包含使用者和时段，因而支持后句 then 的结果。B 虽有 cupboard，与设备相关，但颜色不能提供预约信息。'),
                ('放回三句通读', '需要公平分配 → 设置共享预约表 → 大家查看占用和可用时段，链条完整；C 没有解决眼前共享问题，也带不出后句。'),
            ], '选 A。预约表是连接“公平共享”与“知道使用时段”的具体方法。', '不要问“这个选项有没有同一个词”，而要问“它能否使空后这件事顺理成章发生”。'),
            example('补上因果链中缺的一环', '原创片段：At first, the recording group listened to every interview from beginning to end whenever they needed one detail. This took too long. ____. As a result, they could jump straight to the part they needed.\nA. They added a short topic label and a time mark to each section.\nB. They invited more people to be interviewed.\nC. They stopped keeping any of the recordings.', [
                ('标出问题和结果', '问题是每次从头听找细节太费时间；结果是能直接到所需部分。空处必须说明一种定位改进。'),
                ('核验对象与动作', 'A 的 They 承接 recording group 的成员，标签和时间标记给各段定位；section 呼应录音片段，不需要重复原文每个词。'),
                ('检查其余选项为什么不够', 'B 增加采访对象不能解释快速定位；C 不保留录音反而使后文跳到所需部分失去基础。A 才同时满足两侧因果。'),
            ], '选 A。给各段加主题标签和时间标记，解释了为何后来可以直接定位。', '当空后有 As a result 时，先找缺失的原因，再查代词所指和具体操作是否真能产生该结果。'),
        ],
        [
            contrast('有 equipment 一类词：话题相关', '提供预约信息并解释 then 后结果：逻辑相接', '话题相关是弱线索，两侧关系成立才足以支持。'),
            contrast('前句合适，后句无来由', '前句提出需要，空句给办法，后句说明效果', '每个空至少做一次前后双向核验。'),
        ],
        ['段首可能承上转折，段尾可能给例子或过渡，不能按位置硬定唯一功能。', '连接词本身不能证明关系；必须说清具体原因、对比或例子。', '两项都能接前句时，比较空后信息与整段任务，不只按关键词投票。'],
        ['先判断缺失功能，再用词汇和指代核验，最后通读全文。', '能说明前接什么、后引什么，比背三步口诀更重要。'],
    ),

    # 七选五·代词指代与段首空/段尾空
    'READ-0021': guide(
        '段首不总是口号，段尾也不总是总结。看它和周围句子的关系，再检查代词有没有站得住的所指，才能把段落接完整。',
        [
            concept('段首空先看覆盖范围', '若下文连续介绍同一办法的几个方面，段首可能提出总建议；若下文改变方向，段首也可能是转折或承接上一段。选项应覆盖实际内容，不能用只讲一个小细节的句子替代整段功能。'),
            concept('段尾空看它是否完成当前任务', '段尾常给总结或结果，也可能补例子、提醒限制，或引向下段。先看前面已完成了什么、还需要什么；不要见到 In short 就认定必填段尾。'),
            concept('代词需要可识别内容，不要求只看空前一句', 'these steps 可以概括前面几项动作，this question 可以承接上一段末的问题；有些表达会在后文具体展开。优先向前寻找，再核对必要的后文，不以“当前句前没名词”就自动排除。'),
            concept('单复数只是检验之一', 'two methods 可以接 they，但若后文说的性质不适用于这两种方法，仍不合适。this approach 要能对应一项做法，不能因为附近有单数人名就指过去；人的单数 they 则需按具体语境判断。'),
        ],
        [
            example('段首总建议要覆盖三个动作', '原创段落：____. Write down the destination, check which entrance is open, and save a copy of the route before leaving. These steps make it less likely that you will search for basic information on the way.\nA. Prepare the essential journey details in advance.\nB. The entrance is the only detail that matters.\nC. They were closed all week.', [
                ('先收集下文共同点', '记目的地、查开放入口、保存路线都属于出发前准备出行信息。段首需要覆盖这三项，而不是只讲入口。'),
                ('用指代验证结构', '末句 These steps 概括中间列出的三个步骤；它不是指三个地点。A 总提准备信息，后文列步骤，末句写作用，层次完整。'),
                ('比较错误项的范围与所指', 'B 的 only 与另外两项准备相冲突；C 的 They 在这段找不到支持其关闭状态的对象，也无法统领后面的建议。'),
            ], '选 A。总建议覆盖三个步骤，These steps 再把这些动作合起来说明作用。', '段首空先问“下文共同在做哪件事”，再查总句有没有过宽、过窄或增加无证据的绝对词。'),
            example('段尾 these records 接的是记录，不是人', '原创段落：After each rehearsal, the group noted where they had paused and which instructions had caused confusion. They also wrote down the changes they wanted to try next time. ____.\nA. These records gave them a clear starting point for the next rehearsal.\nB. These people had never rehearsed before.\nC. In short, careful notes remove every possible performance problem.', [
                ('辨认已经形成的内容', '前两句记录停顿处、造成困惑的指令以及下次拟尝试的修改。合在一起是 records，即排练记录。'),
                ('代回段尾并检查指代', 'A 的 These records 概括前面所记的内容，them 指小组成员；这些记录为下一次排练提供起点，接上 next time。'),
                ('核对总结有没有夸大', 'B 换成人员经历且没有证据；C 虽有 In short，却声称消除 every possible problem，远超过做记录提供帮助的程度。'),
            ], '选 A。段尾说明记录的后续用途；These records 回指前文两类笔记内容。', '总结应把上文整合起来，不能把“提供帮助”升级为“解决全部问题”；连接词漂亮也不能弥补证据不足。'),
        ],
        [
            contrast('these steps：回指几项操作', 'these records：回指记录下来的内容', '指示词后的名词给出类别，需与上文内容一致。'),
            contrast('段首覆盖下文全部要点', '段首只谈其中一项并排斥其他项', '总句的范围与下文展开必须匹配。'),
        ],
        ['不要把代词“最近原则”当硬规则，必要时读上一段和后文。', '人、方法、问题、记录不是同一种对象，数相同不代表所指可互换。', '位置不决定唯一功能；必须用具体前后文说明为何是总述、结果、转折或过渡。'],
        ['先看段落工作，再看覆盖范围和衔接方向。', '展开 this/these 所指的完整内容，检查类别、数、性质与后续用途。'],
    ),

    # 关键词识别与读题预判
    'LISTEN-0001': guide(
        '先读问题，是为了知道要找哪一类信息，不是提前猜好答案。下面是原创文字脚本的方法示范，没有配套音频；读懂脚本不计作完成听力练习。',
        [
            concept('疑问词后面还有一个关键动作', 'When 不只意味着找任意时间，还要看问的是开门、集合、开始还是截止。What should ... bring 问携带要求，不是问活动会用到的所有物品。把疑问词和动作一起标出来。'),
            concept('选项差异帮助分配注意力', '若三个选项都是物品，关注哪件是必须自带、哪件由主办方提供、哪件只是建议。若都是时刻，给每个数字记上事件标签；不要只抄数字。'),
            concept('等限制与修正说完再决定', 'must、optional、provided、instead、actually 等词会改变范围或安排。预判是准备好接收这些关系，不能听见一个选项里的词就结束核验。'),
            concept('读脚本与真听音要分开记录', '本页只示范如何从文字中整理问题和证据；没有声音，不能训练或测出实际辨音、语速适应和听觉记忆。真正听力练习需使用另行提供的可播放材料，并按实际完成情况记录。'),
        ],
        [
            example('问“必须带”，不是“听到什么物品”', '原创文字脚本，无音频：Host: Welcome to the printmaking session. We provide aprons and all the tools. You must bring an old shirt to wear under the apron. A water bottle is optional.\nQ: What must participants bring?\nA. An apron. B. An old shirt. C. A water bottle.', [
                ('读题预判信息类别', 'must bring 指必须自己带的物品。三项分别是围裙、旧衬衫、水瓶，需要区分提供、要求和自愿。'),
                ('给物品贴关系标签', 'aprons → we provide，由主办方提供；old shirt → must bring，明确自带；water bottle → optional，可选择，不是必须。'),
                ('核对答案保留要求强度', 'B 与 must bring 直接对应；A、C 虽在脚本中出现，却分别换掉了提供者与义务强度。'),
            ], '选 B，An old shirt。这里展示的是读题与证据整理方法，不是一次已完成的听音作答。', '实际听音时可用“提供／必带／可选”作短记；不必逐字抄写整句，但不能漏掉决定关系的小词。'),
            example('三个时间属于三个动作', '原创文字脚本，无音频：Host: The building opens at 8:10. Please be at the registration desk by 8:40. The introduction starts at 9:00.\nQ: What is the latest time participants should reach the registration desk?\nA. 8:10. B. 8:40. C. 9:00.', [
                ('确定题目问的动作和边界', '问最迟何时到登记台，不是建筑开门时间，也不是介绍开始时间。latest 与 by 指向到达截止点。'),
                ('给每个时间绑定事件', '8:10 → 建筑开放；8:40 → 最迟到登记台；9:00 → 介绍开始。三个数字都真实出现，必须按事件选择。'),
                ('保留 by 的准确意思', 'by 8:40 是不晚于 8:40，不等于必须恰好在这一刻到。B 是所问的最迟时间；不能选 9:00 而认为赶上开场就满足登记要求。'),
            ], '选 B，8:40。参加者可以更早到登记台，最迟不晚于 8:40。', 'by 与 before 不能混作同一个截止边界；读题时记下“最迟到达”而不只是“时间”。此脚本仍只计方法学习。'),
        ],
        [
            contrast('题干关键词：must bring', '听到的内容：provided / optional / must bring', '问题要的关系与脚本中的关系一致才选。'),
            contrast('提前猜定答案后只找支持词', '提前确定信息类别后接收全部相关证据', '预判用来分配注意力，不能替代实际信息。'),
        ],
        ['不要把所有时间数字当成同一事件，也不要自动把 by 译成严格早于。', '阅读脚本、默读对话均不等于已进行真实听音训练。', '真实录音中的修正、否定与条件要听完整，不实行“听到即选”的机械规则。'],
        ['问题动作与限定 → 选项差异 → 信息关系标签 → 最终核验。', '本页完成的是方法示范；听音练习的完成记录必须另有真实音频和作答依据。'],
    ),

    # 地点与场景推断
    'LISTEN-0003': guide(
        '地点推断不是“听见一个词就猜一个地方”。先辨认双方正在办什么事，再看哪些线索共同支持某个场景。以下原创对话仅有文字，没有配套音频，也不计作已完成听力。',
        [
            concept('先分现在地点、过去地点和目的地', '对话里提到车站，可能只是计划稍后去那里。Where are they talking 问当前场景；Where will they meet 问未来集合地，两题不能共用一个随便听到的地点。'),
            concept('把词放进共同的服务或活动中', 'counter、ticket、appointment 等词可出现在多种地点。要结合拿什么、办理什么、对方给什么指示，形成一个能解释整段互动的场景。多线索是相互验证，不是凑到三个词就自动正确。'),
            concept('“最可能”也需要证据边界', '某场景比选项中的其他场景更能解释动作时，可以做有依据的推断；不能进一步确定现实中哪一家店、哪个城市。角色或地点若证据不足，就保留不确定性。'),
            concept('文字能展示推理，声音能力需另测', '此处通过脚本练习区分场景线索及地点角色，不提供口音、重音或声音环境证据。没有音频时，不声称听到了语气、背景广播或其他声音。'),
        ],
        [
            example('提到车站，却正在洗衣店取衣服', '原创文字脚本，无音频：Customer: I need my coat before I leave for the station. Here is the collection ticket.\nAssistant: Your coat has been cleaned and pressed. I will take it off the rail and put it in a cover.\nQ: Where are the speakers most likely talking?\nA. At a dry cleaner’s. B. At a railway ticket office. C. In a café.', [
                ('区分地点的角色', 'station 出现在 before I leave for ... 中，是顾客之后的目的地，不是当前对话地点的直接证据。'),
                ('结合当前办理的业务', 'collection ticket 用于取回物品；coat has been cleaned and pressed 表示外套已清洗熨烫；从挂杆取下装袋构成取干洗衣物的连续动作。'),
                ('与全部选项比较', 'A 能同时解释取衣凭据、清洗熨烫和装袋；B 只被 station/ticket 的表面词形吸引，C 没有支持。'),
            ], '选 A，At a dry cleaner’s，即干洗店。这是根据文字脚本作出的场景推断。', '先标出“现在正做什么”与“之后去哪里”，再用完整动作组合判断，不能让一个明确地名抢走答案。'),
            example('几个通用词要结合寄件动作', '原创文字脚本，无音频：Customer: This parcel is going to my cousin. Could you weigh it and tell me the standard postage?\nClerk: Certainly. Put it on the scale. Would you also like a tracking number?\nQ: Where are the speakers most likely talking?\nA. At a post office. B. At a supermarket checkout. C. At a hotel reception desk.', [
                ('读出双方正在完成的任务', '顾客要把包裹寄给一位堂／表兄弟姐妹，询问重量对应的标准邮费。不是购买食物称重，也不是办理住宿。'),
                ('让线索互相支持', 'parcel、postage、tracking number 一起构成邮寄业务；scale 本身只是秤，在其他地点也会出现，不能单独决定。'),
                ('限制推断范围', '在三个选项中邮局最能解释整段；脚本没有提供任何城市、具体分支机构或邮费金额，不应继续补充。'),
            ], '选 A，At a post office。依据是称重、邮费和追踪号码共同指向寄件业务。', '把场景词当成完整动作里的词来学即可；本页不另设每日背词任务，也不把文字阅读算成真实听音。'),
        ],
        [
            contrast('station 是将去的地点', '领取洗熨好的外套是当前业务', '题目问现在场景时，优先解释当前互动。'),
            contrast('单独的 scale：多个场景都可能有', 'weigh a parcel + postage + tracking：共同支持寄件场景', '推断看线索组合的解释力，不靠某词独占一个地点。'),
        ],
        ['不把 renew、ticket、counter 等词说成某场所专属。', '若对话是在电话中，不能仅据讨论的服务就断言两人身处同一地点。', '没有音频就不能虚构听到的背景声、口音或语气证据。'],
        ['分清所问地点角色 → 识别当前任务 → 合并线索 → 比较选项并守住证据边界。', '文字脚本只示范方法，真实地点听辨需另用可播放音频练习。'],
    ),

    # 观点与态度（转折后定位答案）
    'LISTEN-0005': guide(
        'but 后常有重要补充，却不自动抹掉前面的话。先确定题目问谁、评价什么、问哪个时点，再把赞成、顾虑和最终选择合起来。下面仅用原创文字脚本示范，没有配套音频，不计听力完成。',
        [
            concept('锁定说话人、对象和时间', '别人称赞某人的作品，不等于作者本人很满意；一开始的想法也可能与最后决定不同。给评价旁标上“谁／对什么／起初还是现在”，防止移花接木。'),
            concept('转折说明修正或限制，不是删除键', 'The instructions are clear, but the pieces are fragile. 同时肯定说明清楚、指出零件脆弱，整体可能是褒贬兼有。最终问整体评价时，两部分都要保留；若问具体顾虑，就定位相应部分。'),
            concept('区分评价、建议和已作决定', 'It might be useful. 是可能有用的评价；Why not try it? 是建议；Let’s book it. 才表达一种决定或提议的推进。不能由“可以考虑”推成“已经选定”，也不能由礼貌回应推成热烈支持。'),
            concept('态度强度必须有实际证据', 'not ideal 不等于完全无法接受，I would rather ... 常说明偏好。语气在真实录音中可能有作用，但文字示范只能根据措辞和上下文判断，不能声称听到了讽刺或兴奋的语调。'),
        ],
        [
            example('转折后的一个问题不等于否定全部', '原创文字脚本，无音频：Woman: Was the model kit worth buying?\nMan: The instructions were clear, and I enjoyed putting it together. But two of the small pieces broke easily, so I would choose a stronger kit for a younger child.\nQ: What does the man think of the kit?\nA. Enjoyable, but some parts are too fragile.\nB. Completely useless because the instructions are unclear.\nC. Perfect for every child.', [
                ('锁定评价对象', '问男士对 model kit 的评价，不能只找购买建议，也不能把女士的提问当成评价。'),
                ('并列记下肯定和顾虑', 'instructions clear 与 enjoyed 肯定说明及组装体验；two small pieces broke easily 提出部分零件易断的问题，后续给年龄更小的孩子选更结实套件的建议。'),
                ('比较整体概括的范围', 'A 同时保留享受体验与部分易损；B 否定了明确的 clear；C 的 every 和 perfect 抹掉了对年龄更小的孩子使用的顾虑。'),
            ], '选 A。男士觉得组装过程有趣，但部分零件容易损坏；并非全盘否定，也未认为适合每个孩子。', '整体态度题可做“肯定／顾虑／条件”三栏短记。此处是读文字示范，不能据此登记为一次听音训练。'),
            example('起初担心与现在评价不要混在一起', '原创文字脚本，无音频：Man: You were worried that the weekend workshop would be too advanced. How was it?\nWoman: At first, I thought I would struggle. But the tutor explained each stage carefully, and I managed the final task on my own. I am glad I went.\nQ: How does the woman now feel about attending the workshop?\nA. Pleased that she attended. B. Certain that it was too difficult. C. Uninterested in trying the tasks.', [
                ('圈出题目的时点', 'now feel 问现在对参加工作坊的感受，不是参加前的担心。男士先提到的 worried 属于旧的想法。'),
                ('追踪观点更新的证据', 'At first 引出原先担忧；But 后解释教师逐步指导，随后她独立完成最后任务，说明体验改变了原先预期。'),
                ('用明确结论核验', 'I am glad I went 直接表示庆幸参加，支持 A；B 仍停在最初猜测，C 与实际投入并完成任务的叙述不合。不能进一步说她已掌握所有技能。'),
            ], '选 A。她现在很高兴参加了工作坊；“太难”的担心属于开始前的预期。', '题目若改问 What had worried her before the workshop?，答案会是难度担忧。先看时点，不能机械永远选最后一句。'),
        ],
        [
            contrast('明确赞成某一点，同时提出一项顾虑', '因为出现 but 就把前面所有肯定删除', '整体态度由相关信息共同决定。'),
            contrast('I might try it.：可能尝试', 'I have decided to try it.：已经作出决定', '选项的确定程度不能高于说话人的原话。'),
        ],
        ['不使用“固定比例的答案在转折后”这类无来源保证。', '不能把另一说话人的恭维、起初的想法或礼貌致谢当成题目所问的最终态度。', '本页没有音频，不凭想象补充语气，也不算完成实际听力练习。'],
        ['人物／对象／时点 → 肯定和顾虑 → 修正与结论 → 选项强度核验。', '把转折当重要路标，同时保留题目需要的前文证据。'],
    ),
}


NEXT_SOURCES = [
    {
        'title': "British Council · Articles: 'a', 'an', 'the'",
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/a1-a2-grammar/articles-a-an-the',
        'scope': 'GRAM-0301：可数单数限定、泛指与可识别对象、a/an 按声音选择及复数/不可数名词零冠词；场景与例句原创。',
    },
    {
        'title': "British Council · 'it' and 'there' as dummy subjects",
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/it-there-dummy-subjects',
        'scope': 'GRAM-0302：天气时间表达及 it 作形式主语的基础用法；不将不同 it 结构混称，例句原创。',
    },
    {
        'title': "Oxford Advanced Learner’s Dictionary · It",
        'url': 'https://www.oxfordlearnersdictionaries.com/us/definition/english/it_1',
        'scope': 'GRAM-0302：it 可先占主语或宾语位置并由后续内容说明，包含 find it 结构；示范句与讲解另行原创。',
    },
    {
        'title': 'Cambridge English Grammar Today · Pronouns: personal',
        'url': 'https://dictionary.cambridge.org/nl/grammatica/brits-grammatica/pronouns-personal-it',
        'scope': 'GRAM-0302、READ-0002：主格宾格、指代功能、无具体所指的 it 及指代人的单数 they；原文为英语正文，示例另行原创。',
    },
    {
        'title': 'Cambridge English Grammar Today · Prepositional phrases',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/prepositional-phrases',
        'scope': 'GRAM-0304：介词补足成分常为名词/代词/-ing，也可包括 wh-从句；反对“介词绝不能接从句”的过度概括。',
    },
    {
        'title': 'Cambridge English Grammar Today · Before',
        'url': 'https://dictionary.cambridge.org/us/grammar/british-grammar/before',
        'scope': 'GRAM-0304、LISTEN-0001：before 严格早于、by 不晚于、until 表持续到某时点的区分；全部时间情境原创。',
    },
    {
        'title': "British Council · Contrasting ideas: 'although', 'despite' and others",
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/contrasting-ideas-although-despite-others',
        'scope': 'GRAM-0304：despite/in spite of 与 although 的常见后接结构，含 despite the fact that；例句与教学推理原创。',
    },
]
