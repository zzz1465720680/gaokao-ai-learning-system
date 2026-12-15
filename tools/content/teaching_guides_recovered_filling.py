"""Complete recovered entries only; new subset wrapper, not old full-file bytes."""
from .teaching_guides import concept, example, contrast, guide
RECOVERED_GUIDES = {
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

}
