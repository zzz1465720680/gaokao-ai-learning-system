"""NEW ENRICHMENT (2026-10-01), not recovery of the missing complete guides.

The six worked examples are copied from the current authoritative
teaching_guides_foundation_fragments.py, including any separately reviewed
source clarifications. Exact preservation against stable 00659f3 applies except
those reviewed clarifications; no corrected example is hard-coded here.
All concepts, contrasts, pitfalls,
recaps, and sentence maps below are newly authored from the original
COURSE_CONTENT/knowledgeBase topics. They do not authenticate lost historical
files. Count each of the six recovered examples once, as part of a full guide.
"""
from copy import deepcopy
from .teaching_guides import concept, contrast, guide
from .teaching_guides_foundation_fragments import FOUNDATION_EXAMPLE_FRAGMENTS

FOUNDATION_IDS = ('GRAM-0001', 'GRAM-0002', 'GRAM-0004')


def recovered_examples(kid):
    return deepcopy(FOUNDATION_EXAMPLE_FRAGMENTS[kid]['examples'])


def sentence(text, meaning, *parts):
    return {
        'sentence': text,
        'meaning': meaning,
        'parts': [{'text': text, 'role': role, 'note': note} for text, role, note in parts],
    }


FOUNDATION_GUIDES = {
    'GRAM-0001': guide(
        '先把一句话读成“谁或什么，做了什么或处于什么状态”，再给这些部分起语法名字。'
        '这一课不要求先背五行字母：我们会先看每一部分在说什么，再看它们怎样组成五种基本句型。'
        '完整示范会直接给出拆解和理由，没弄懂时可以反复看，不必先做题。',
        [
            concept('先分清“一个词”和“一个位置”',
                    '名词、动词、形容词是在说词本身的类别；主语、宾语、表语是在说它在这句话里的工作。'
                    'map（地图）是名词，在 We found the map useful. 中，the map 整组占宾语位置。'
                    'useful（有用的）是形容词，这里在说明地图的性质，占宾语补足语位置。'
                    '不能只看到“是名词”就认定“是主语”，也不能把一个成分只当成一个单词。'),
            concept('主语和谓语：先找到正在谈谁、谈什么事',
                    '主语是本句要说明的对象，常是一整组表示人或事物的词。谓语动词表达它的动作、状态或变化。'
                    'The young volunteers at the station gave the visitors a clear map. 说的是“车站的年轻志愿者给游客地图”。'
                    '主语整组是 The young volunteers at the station，中心词是 volunteers；gave 是 give（给）的过去式，是本句谓语动词。'
                    '“找主语”与“找主语中心词”是两种精细程度：整组要保留意思，中心词帮助看骨架。'),
            concept('一个谓语动词部分，可能由几个词组成',
                    '这里把句型里的 V 理解为完整的谓语动词部分。它可以只有 gave，也可以是 has changed（已经改变）、'
                    'was reading（当时正在读）、had started（到过去某时之前已开始）。辅助词和后面的主要动词一起表达时态等信息。'
                    '因此 has changed 不是两个互不相干的谓语；只留下 changed 又会漏掉原句时间关系。'
                    '本课先看普通陈述句；疑问句倒装、祈使句省略主语等结构另有规则，不能凭“主语一定在最前面”判断所有句子。'),
            concept('主谓与主谓宾：动作后有没有本次表达需要的对象',
                    '主谓 S + V：S 是主语，V 是谓语动词。示范中的 the film / had started（电影在那之前已开始）可以独立表达核心事件，'
                    'start 在这里没有接动作对象。already（已经）只是进一步交代时间意味。'
                    '主谓宾 S + V + O：O 是宾语，表示动作涉及的对象。原课程的 The new library / attracts / many students. '
                    '就是“新图书馆吸引很多学生”：many students 回答“吸引谁”。'
                    '一个动词是否接宾语，要看它在当前句中的用法；不是给每个动词永久贴上同一种句型标签。'),
            concept('主系表：后半部分在描述主语，不是另找一个对象',
                    '主系表写作 S + V + C，此处 C 表示表语。系动词把主语和它的性质、身份或状态连起来，系动词本身属于谓语动词；表语是后面真正说明主语的部分。'
                    'The quality / was / different. 意思是“质量不同”：different（不同的）说明 quality 的状态，不是被“was”作用的对象。'
                    '原课程的 The reason / remains / a mystery. 表示“原因仍是个谜”，a mystery（一个谜）是名词短语作表语。'
                    '所以表语可以是形容词，也可以是名词短语，不能死记“系动词后只能是形容词”。系动词看当前用法，不是看到某个拼写就固定判定。'),
            concept('主谓双宾：给谁，与给什么，是两条不同的信息',
                    '主谓双宾写成 S + V + IO + DO。IO 是间接宾语，DO 是直接宾语；在 give 这一类表达中，可先理解为“接收者”和“给出的事物”。'
                    'Volunteers / gave / visitors / a map. 中，visitors 是接收者，a map 是给出的东西；游客不是地图。'
                    '原课程 He gave me a book. 同样先说给谁，再说给什么；若把书放前面，要改成 He gave a book to me.，不能直接写 gave a book me。'
                    'to me 是介词短语，不再按两个连续宾语标注。这个改写适用于 give；其他动词能否这样换，需要核对它的搭配，不能照搬。'),
            concept('send 的两种写法：接收者和寄出的东西不变',
                    'send 表示“发送、寄送”，过去式是 sent。它也可以用 send + 人 + 物，或 send + 物 + to + 人。'
                    '前一种先说接收者、再说寄出的东西；后一种先说东西，再用 to 指明接收者。'
                    '两种写法中的人和物不能交换角色，东西移到前面后也不能把 to 丢掉。'
                    '这里讲的是 send 的具体搭配，不表示每个动词都能把两个宾语这样互换。'),
            concept('主谓宾补：后一部分在继续说明同一个宾语',
                    '主谓宾补写成 S + V + O + C，C 在这里指宾语补足语。We / found / the map / useful. 是“我们发现这张地图很有用”。'
                    'the map 是被评价的对象；useful 补充它的性质，可以读成“地图是有用的”。它不是第二件被找到的东西。'
                    '原课程 The news / made / us / happy. 也一样：happy 描述 us 的感受，因此用形容词，而不是表示动作方式的 happily。'
                    '本课的“宾语是怎样的”检验适用于这些形容词宾补；宾补还可能表示宾语做什么，后面的课程会进一步展开。'),
            concept('五种句型是阅读起点，不是删句子的许可证',
                    '先读清主语与完整谓语，再看后面是对象、对主语的说明、两个对象，还是对宾语的说明。'
                    '缩句是在心里暂时放下修饰，帮助看关系；读懂后仍要补回“哪群人、哪张地图、发生在什么时候”。'
                    '不能把所有介词短语或所有从句都当成可有可无：有的动词需要地点等补足信息，有的从句本身就是主语或宾语。'
                    '五种基本句型概括本课的常见骨架，不穷尽英语全部结构，也不表示“句子只准有一个动作”。'),
        ],
        recovered_examples('GRAM-0001'),
        [
            contrast('gave / the visitors / a clear map：游客接收地图，是“给谁 + 给什么”。',
                     'found / the map / useful：有用的是地图，是“对象 + 对对象的说明”。',
                     '双宾语是两个角色；宾语和形容词宾补构成“这个对象具有这种性质”的关系。不能只数谓语后有几块词。'),
            contrast('The quality was different.：different 说明主语 quality，是表语。',
                     'We found the map useful.：useful 说明宾语 the map，是宾语补足语。',
                     '两者都描述性质，但描述对象不同。先指出“它在说明谁”，再贴成分名称。'),
            contrast('The young volunteers at the station：完整主语，告诉我们是哪群志愿者。',
                     'volunteers：主语中心词，帮助看清骨架。',
                     '缩句不是改译文。分析时能区分整组与中心，理解时不能把 young 或 at the station 的意思丢掉。'),
        ],
        [
            'gave、has changed、was reading 都能构成完整谓语动词部分；不能把辅助词漏掉，或把同一动词组合拆成两个独立谓语。',
            '名词短语可作宾语，也可作表语。a mystery 说明主语的身份，不因它是名词就变成宾语。',
            '形容词宾补说明宾语的性质；本句的 happily 表动作方式。happy 与 happily 在原课程句子中不能随意互换。',
            '“接收者 + 事物”帮助理解 give 的双宾结构，不是所有相邻的两个名词短语都能套用这个判断。',
            '基本句型按每个分句分别分析。一个长句里可以有主句和从句，不能把整个句子的第二个动词一律判错。',
        ],
        [
            '先读意思 → 找本分句的完整谓语动词 → 找它说明的主语 → 辨认后面各部分的关系。',
            '主谓说事件；主谓宾说对谁或什么；主系表说明主语；双宾说两个角色；宾补继续说明宾语。',
            '判断时说清“谁在做什么、后面的词说明谁”，比先背字母可靠。读懂示范后，再自行决定是否进入练习。',
        ],
    ),
    'GRAM-0002': guide(
        '长句看起来复杂，往往是因为“哪一个人或东西”的说明夹在主语和谓语之间。'
        '先把句子分成几块，分清谁在说哪件事，再给每块标名字。'
        '这一课会直接带你读懂书的推荐与观点变化、两组答案的质量，不要求你先独立拆句。',
        [
            concept('词性、短语、句子成分：三个问题不要混在一起',
                    '词性问“这是哪一类词”，如名词 book、动词 recommend（推荐）、形容词 different（不同的）。'
                    '短语是一组在句中一起工作的词，例如 The quality of the answers（答案的质量）整体表示一个概念。'
                    '成分问“这组词在本句做什么”：它可以整体作主语，其中 of the answers 又在说明“什么的质量”。'
                    '同一组词可以外层占一个位置、内层还有修饰关系；层次不同，并不矛盾。'),
            concept('先分“句子”与“分句”，再找主句谓语',
                    '句子可以只有一套主谓关系，也可以包含几套。这里的分句可先理解为包含主语和谓语动词的一层表达。'
                    '能承担整句主要陈述的是主句；依附在某个位置、帮助限定或补充意思的是从句。'
                    'The book that my teacher recommended last week has changed my view of science. 中，外层说“书改变了看法”，'
                    '内层说“老师上周推荐了这本书”。主句谓语是 has changed，从句谓语是 recommended，二者各有归属。'
                    '不是整句只能有一个谓语，也不是每看见一个动词形式就多出一个分句；非谓语和省略结构以后再细讲。'),
            concept('主语、宾语、表语、宾补：先抓骨架上的工作',
                    '主语是被说明的对象，谓语动词说它做什么或怎样。宾语是动作涉及的对象，表语通过系动词说明主语，宾语补足语继续说明宾语。'
                    '书的例子中，The book ... 是主语整组，my view of science 是 has changed 的宾语，意思是“我对科学的看法”。'
                    '质量的例子中，The quality ... 是主语整组，was 是系动词，different 是表语。'
                    '上一课 We found the map useful. 中，useful 是宾补。可见主干不能一律简化成“主 + 谓 + 一个宾语”，双宾和宾补仍要保留。'),
            concept('help 后的动作：说明被帮助的人做什么',
                    'help + 宾语 + 动词原形，表示“帮助某人做某事”。后面的原形动词就是不带 to 的不定式：它说明这个宾语所做的动作。'
                    '按本课的基本句型分析，它作宾语补足语；help 后也可以用带 to 的不定式，基本意思相同。'
                    '例如短语 help students find their classrooms（帮助学生找到教室）里，students 是 help 的宾语，也是 find 的动作执行者；'
                    'their classrooms 是 find 的宾语。主句的谓语是 help 在句中使用的形式，find 在这里不是另起一个独立谓语。'
                    '缩句时不能把这次帮助的具体内容 find their classrooms 当成随意删去的修饰；它说明帮助学生做什么。'),
            concept('定语：说明“哪一个、什么样的”，通常跟着名词找',
                    '定语是限定或说明名词的部分。The young volunteers 中 young 说明志愿者的特征；'
                    'The book that my teacher recommended last week 中，从 that 到 last week 整个从句限定“哪本书”。'
                    'that 在此连接 book 与从句，并在从句中代表被推荐的书，作 recommended 的宾语。'
                    '从句内可还原意思为 my teacher recommended the book last week；原句用 that 已经指回 book，不要再添加一个 the book 当重复宾语。'
                    '把它暂时括起来后，外层仍是 The book has changed my view of science.。'),
            concept('状语：交代什么时候、在哪里、为什么、怎样',
                    '状语常说明动作发生的背景或方式，也可说明整句话的条件等。书的例子中 last week（上周）说明老师“推荐”的时间，属于定语从句内部。'
                    '它不限定主句“改变看法”一定发生在上周，所以主句仍可以用 has changed 表达与现在有关的变化。'
                    '一个整体作定语的从句，内部仍能有自己的主语、谓语、宾语和状语。'
                    '成分名称要说明所在层级：last week 是从句里的时间状语，不是“修饰整句所有动词的过去标志”。'),
            concept('介词短语做什么，要看它与谁相连',
                    '介词短语由介词和后面的对象组成，如 of the answers（答案的）、from the two groups（来自两个组）。'
                    'The quality of the answers from the two groups was different. 的自然读法是：先用 from the two groups 说明 answers 的来源，'
                    '再用 of the answers ... 说明是哪一方面的 quality。整组主语中心仍是单数 quality。'
                    '因此用 was，不能被靠得更近的 groups 带成 were。介词短语在别的句子里也能说明动作发生地点，不能见到介词就固定标“定语”或“状语”。'),
            concept('同位语：把同一个对象再说一遍，不是另加一个主语',
                    '同位语用另一种说法解释同一个人或事物。可先从名词组 my teacher, Ms Li（我的老师，李老师）理解：两个说法在这里指同一个人。'
                    '把这个整体放进主语位置，也不因出现两个名字就变成两个人。'
                    '而 the quality of the answers 中，quality 是质量，answers 是答案，二者不是同一个对象，所以 of the answers 不是同位语。'
                    '逗号本身不能证明同位关系，必须先核对“是不是在换一种说法指同一个对象”。'),
            concept('后置修饰里出现动词形式，也未必是主句谓语',
                    '原课程 The boy standing by the door is my brother. 表示“站在门边的男孩是我弟弟”。'
                    '主句是 The boy / is / my brother；standing by the door 说明哪位男孩，是后置定语。standing 不是本句独立承担时态的谓语。'
                    '原课程 Determined to win, she trained every day. 中，she 是主语，trained 是谓语；开头的 Determined to win 说明她下定决心获胜的状态。'
                    '所以找谓语不能只看词尾 -ing 或 -ed，要找它是否和主语构成当前层级的完整表达。'),
            concept('缩句之后要补回信息，也要保留必需成分',
                    '可用三层来读：外层“书改变了看法” → 书的限定“老师推荐的” → 推荐的时间“上周”。'
                    '质量句也一样：外层“质量不同” → 什么的质量“答案的” → 哪些答案“来自两组的”。'
                    '这个办法是在既定结构中辨认层次，不是把所有从句、介词短语一刀删掉。'
                    '从句也可能整体当主语或宾语，有些补足信息由动词本身要求；原有“其余皆为修饰”的缩写不能覆盖这些情况。'
                    '最后按原句把重要限定补回来，避免骨架对了、实际意思却丢了。'),
        ],
        recovered_examples('GRAM-0002'),
        [
            contrast('that my teacher recommended last week：外层整体限定 book，是定语从句。',
                     'last week：内层说明 recommended 的时间，是从句里的状语。',
                     '先说清在哪一层分析。同一串词的外层作用与内部成分可以同时成立。'),
            contrast('The quality of the answers from the two groups：完整主语。',
                     'quality：决定本句 was 单数形式的主语中心。',
                     '离得最近不等于就是主语：groups 在介词短语里，不会自动接管主语位置。'),
            contrast('my teacher, Ms Li：两个名词说法解释同一个人，是同位关系。',
                     'quality of the answers：质量与答案不是同一个对象，是限定关系。',
                     '同位语看“同指”，定语看“限定或说明”；不是按逗号或名词个数机械分类。'),
            contrast('has changed：主句的完整谓语动词部分。recommended：定语从句的谓语。',
                     'standing by the door：原课程里修饰 boy 的非谓语结构，主句谓语是 is。',
                     '先分层再找完整谓语，不能把所有有动作意思的词都算成主句谓语。'),
        ],
        [
            '“找主干”不等于“把所有从句删掉”。从句可能占主语、宾语等位置，删除前须先看它的作用。',
            '主语整组与主语中心词不要混写。The quality of the answers from the two groups 才是完整主语，quality 是中心词。',
            '主句 has changed 与从句 recommended 各自成组；last week 属于推荐这件事，不把两个谓语强行改成同一种时态。',
            'of science 在书的例子中说明是哪方面的 view；不能把它误当成第二个被改变的对象。',
            '位置只提供线索。介词短语、-ing 形式、逗号都不能单独决定成分名称，还要说明它与谁相连。',
        ],
        [
            '先分主句与从句 → 每层找主语和完整谓语 → 保留宾语、表语等必需成分 → 指出修饰成分说明谁。',
            '整体与中心分开说，外层与内层分开说。短语再长，也可能只占外层的一个主语位置。',
            '缩句用来认关系，补回限定用来读懂原意。能跟着示范说明这两步后，再选择是否练习。',
        ],
    ),
    'GRAM-0004': guide(
        '同一件“读报告”的事，可以说昨天读了、昨晚八点正在读、现在已经读过。'
        '差别不只是动词拼写，还在于你站在哪个时间点、想说完整事件还是其中的过程。'
        '先跟着现成句子看清这几个时间关系，再看形式；不用先凭标志词猜答案。',
        [
            concept('先找完整谓语，再问它对应哪件事',
                    '谓语动词说主语的动作或状态，时态形式把这件事放到时间关系里。'
                    'I read the report yesterday. 中，I 是主语，read 是谓语，the report 是宾语，yesterday 是时间状语。'
                    'I was reading it ... 中，was reading 整组是谓语；I have read it ... 中，have read 整组是谓语。'
                    'read 在这三处拼写可相同或出现在 reading 中，但结构不同：过去式 read 与过去分词 read 拼写相同，过去分词在这里和 have 搭配。'
                    '不要只认出 read 就忽略它前面的辅助词。'),
            concept('把时间线上的三个位置说清楚',
                    '“现在”是说话的时刻；“事件时间”是读报告、到电影院等事情发生的时间；“参照点”是这句话选来观察事件的位置。'
                    'yesterday（昨天）把阅读放进已结束的过去；at eight yesterday evening（昨晚八点）让我们看那个时刻的阅读过程。'
                    'have read 则站在现在回看阅读，用后面的 so I can discuss it now 说明它与现在能讨论的关系。'
                    '时态判断要兼顾时间位置与观察角度，不是给一句中文里的“了”寻找唯一英文形式。'),
            concept('一般过去时：把事件放在已结束的过去',
                    'I read the report yesterday. 先传达“我昨天读了报告”，把阅读作为过去发生的事件来叙述。'
                    '此处 read 用过去式。reach 是规则动词，reach → reached 是规则的过去式变化；read 是不规则动词，read → read 的过去式与原形拼写相同。'
                    '句子没有把镜头停在某个阅读中的时刻，也没有专门强调现在的结果。'
                    '但一般过去时本身不保证“每个字都读完”，实际完成范围要看动词、宾语和语境，不能把“过去式”机械译成“全部完成”。'),
            concept('过去进行时：停在过去某一时刻看过程',
                    'I was reading it at eight yesterday evening. 表示昨晚八点我正在读它，it 指那份报告。'
                    '形式是 was/were + 动词 -ing；这里主语 I 配 was，read 变 reading。was 给出过去，reading 帮助呈现进行中的过程。'
                    '它没有说八点才开始，也没有交代何时结束。阅读可能早已开始，八点时仍在继续。'
                    '时间点帮助确定看哪里，“进行中”的视角还要由意思支持；不是凡有 at eight 都只能用进行时。'),
            concept('现在完成时：从现在回看过去的经历或变化',
                    'I have read it, so I can discuss it now. 的前半句是“我已经读过它”，后半句直接说明现在的关联：“所以现在能讨论它”。'
                    '形式是 have/has + 过去分词；I 配 have，单数第三人称通常配 has。have read 是一个完整谓语动词部分，不是“有 + 阅读”两个事件。'
                    '本例强调过去阅读对现在的作用；现在完成时还可表达延续到现在的状态或到现在为止的经历，不只表示“刚完成”。'
                    '在本课这种标准表达中，不能给同一次阅读直接加 yesterday 而仍保留 have read；若只叙述昨天那次阅读，用一般过去时。'),
            concept('过去完成时：站在过去的参照点，再往更早看',
                    'When we reached the cinema, the film had already started. 中，reached the cinema 是“我们到电影院”，给出过去参照点。'
                    'had started 表示电影在那时之前已经开始：先开始 → 后到达 → 现在。形式是 had + 过去分词；started 在这里是 start 的过去分词。'
                    'When 引导时间状语从句，we 是从句主语，reached 是从句谓语；主句主语是 the film，谓语是 had started，already 表示“已经”。'
                    '从句虽排在前面，它说的到达却发生在后面。事件顺序不能只按词语出现顺序来读。'),
            concept('标志词是证据，要先确认归属和参照点',
                    'yesterday 指已结束的过去，但只约束它所在的事件。上一课书的句子里 last week 限定老师的推荐，主句仍可用 has changed。'
                    'since 表“自从”并把一段经历或状态连到现在时，主句常用现在完成时；since 后表示起点的过去事件可以用一般过去时。'
                    'so far（到目前为止）常把参照点连到现在。by 加过去时点，若表达“到那时之前已完成”，过去完成时很常见；'
                    '但 by 本身不是自动换成 had 的开关，仍要看是在说已经完成的动作，还是在描述当时的状态。'
                    '没有显式时间词时，利用上下文定位各个事件，不是把上下文所有谓语一律改成同一种时态。'),
            concept('“主将从现”先确认是未来时间或条件从句',
                    '原课程 I will call you as soon as I arrive. 表示“我一到就给你打电话”。主句 will call 说将来的电话；'
                    'as soon as I arrive 是给电话事件提供时间条件的从句，arrive 用一般现在时表达未来到达。'
                    '这条规则常用于 when、as soon as、if 等引导的未来时间或条件状语从句；不能扩成“when 后永远不能有 will”。'
                    '原课程的 I will tell him when he will come. 若 when 部分表示要告诉他的内容“他什么时候会来”，则是间接疑问，不是“到他来时”的时间条件，will 可以成立。'
                    '先读清从句是“到什么时候做某事”还是“说明什么时候会发生”，再选形式。'),
            concept('时态、语态、主谓一致，最后分开核对',
                    '时态关心时间关系和动作视角；语态关心主语与动作的关系；主谓一致关心谓语形式是否配合主语。'
                    '原课程 The number of students has risen sharply over the past five years. 表示近五年学生人数大幅上升。'
                    'number 是单数中心，所以是 has；has risen 是现在完成时，risen 是 rise 的过去分词。rise 在这里表示人数自行上升，不接宾语，不用被动。'
                    '不必因为看见 have/has/had 就寻找一个“拥有”的宾语，也不能把 was reading 当成被动：这里 reading 表过程，被动的构成另有要求。'
                    '本课建立常用时间关系；它不是所有时态、语态和所有特殊用法的完整清单。'),
        ],
        recovered_examples('GRAM-0004'),
        [
            contrast('I read the report yesterday.：从现在讲昨天发生的阅读事件。',
                     'I was reading it at eight yesterday evening.：站到昨晚八点，观察当时的过程。',
                     '同属过去，不代表同一视角。一般过去时叙述事件，过去进行时把注意力放在过去某时正在进行。'),
            contrast('I have read it, so I can discuss it now.：参照点是现在，阅读与现在的讨论能力相连。',
                     'the film had already started：参照点是过去的到达，电影在那之前已开始。',
                     'have/has + 过去分词从现在回看；had + 过去分词从过去某点回看。先找参照点，再辨形式。'),
            contrast('When we reached the cinema, the film had already started.：电影先开始，到达在后。',
                     'The film started at seven yesterday.：只交代电影昨天七点开始。',
                     '“在过去发生”本身不要求过去完成时。需要表达相对于过去参照点的更早关系时，才考虑 had + 过去分词。'),
            contrast('as soon as I arrive：给将来的电话事件提供时间条件，用 arrive 表未来。',
                     'when he will come：若表示“他什么时候会来”这一待说明的内容，可用 will。',
                     '主将从现有从句类型和意义边界；不能只认 when 就把 will 删掉。'),
        ],
        [
            '“已经”可能对应不同时间关系。already 不独占现在完成时；本课电影例句就用 had already started。',
            '过去式与过去分词有时同形，如 read、started；靠所处结构辨认，不能只看拼写。',
            '时间状语要分配给所属事件。一个句子里的主句、定语从句、时间从句可以使用不同但互相协调的时态。',
            '不能把“since 后都用完成时”当规则。表示起点的过去事件可用一般过去时，延续或累计到现在的主句常用现在完成时。',
            '看到两个过去动作，先弄清先后和叙述意图。时间顺序已清楚时，不是所有先发生的动作都强制用过去完成时。',
            '“主将从现”不适用于所有含 when 的句子；间接疑问中谈将来仍可用 will。',
        ],
        [
            '划清分句 → 找完整谓语与各自时间线索 → 确定参照点 → 看事件、过程或回看关系 → 核对动词形式。',
            '昨天读了：read；昨晚八点正在读：was reading；现在已读过：have read；过去到达前已开始：had started。',
            '时间词给线索，语境定关系；不能把所有谓语机械改成同一种时态。先读懂示范，再决定是否练习。',
        ],
    ),
}

# New sentence maps preserve every original character, including punctuation.
# A map is explanation attached to an existing example, never an extra example.
FOUNDATION_SENTENCE_MAPS = {
    'GRAM-0001': [
        [sentence(
            'The young volunteers at the station gave the visitors a clear map.',
            '车站的年轻志愿者给游客一张清晰易懂的地图。',
            ('The young volunteers ', '主语内部：中心与前置说明', 'volunteers 是中心，young 说明“年轻的”；再接下块地点限定，共同构成完整主语。'),
            ('at the station ', '主语内部：后置定语', '在这里说明是哪群志愿者；完整主语到 station 为止。'),
            ('gave ', '谓语动词', 'give 的过去式，表示“给”。'),
            ('the visitors ', '间接宾语', '接收者：给谁？给这些游客。'),
            ('a clear map.', '直接宾语', '给出的事物：一张清晰易懂的地图；clear 在内部修饰 map。'),
        )],
        [sentence(
            'We found the map useful.',
            '我们发现这张地图很有用。',
            ('We ', '主语', '这次作出发现或评价的人：我们。'),
            ('found ', '谓语动词', 'find 的过去式；此处指发现、认为。'),
            ('the map ', '宾语', '被评价的对象：这张地图。'),
            ('useful.', '宾语补足语', '有用的，说明地图的性质；不是另一个被找到的对象。'),
        )],
    ],
    'GRAM-0002': [
        [sentence(
            'The book that my teacher recommended last week has changed my view of science.',
            '老师上周推荐的那本书改变了我对科学的看法。',
            ('The book ', '主语中心所在部分', 'book 是外层主语的中心；与后面的定语从句合成完整主语。'),
            ('that my teacher recommended last week ', '定语从句：限定 book', '从句内 my teacher 是主语，recommended 是谓语，that 指回 book 并作宾语；last week 是推荐的时间。'),
            ('has changed ', '主句谓语动词', 'has 和 changed 一起构成现在完成时，表示变化与现在有关；不是两件事。'),
            ('my view of science.', '主句宾语', '被改变的是“我对科学的看法”；view 是中心，of science 说明看法所涉及的方面。'),
        )],
        [sentence(
            'The quality of the answers from the two groups was different.',
            '两组答案的质量不同。',
            ('The quality ', '主语中心所在部分', 'quality 是“质量”，单数；完整主语还包括后面两块限定。'),
            ('of the answers ', '主语内部：限定 quality', '说的是答案的质量，不是把 answers 变成外层主语中心。'),
            ('from the two groups ', '主语内部：限定 answers', '说明这些答案来自两个组；groups 位于介词短语内部。'),
            ('was ', '主句系动词', '与单数中心 quality 对应，用 was。'),
            ('different.', '表语', '说明质量“不同”；不是动作的宾语。'),
        )],
    ],
    'GRAM-0004': [
        [sentence(
            'I read the report yesterday.',
            '我昨天读了这份报告。',
            ('I ', '主语', '阅读的人是我。'),
            ('read ', '谓语动词：一般过去时', '此处为过去式，拼写与原形相同；过去事件由本句时间和结构共同确定。'),
            ('the report ', '宾语', '阅读的对象：这份报告。'),
            ('yesterday.', '时间状语', '把这次阅读放进已经结束的昨天。'),
        ), sentence(
            'I was reading it at eight yesterday evening.',
            '昨晚八点，我正在读这份报告。',
            ('I ', '主语', '仍然是同一个阅读者：我。'),
            ('was reading ', '谓语动词：过去进行时', 'was 与 reading 一起表示过去某时正在进行，不能拆成两个独立谓语。'),
            ('it ', '宾语', '代替前面的 the report，指这份报告。'),
            ('at eight yesterday evening.', '时间状语', '选择昨晚八点作为观察过程的时间点，不等于八点才开始。'),
        ), sentence(
            'I have read it, so I can discuss it now.',
            '我已经读过这份报告，所以现在可以讨论它。',
            ('I ', '前一分句主语', '读过报告的人是我。'),
            ('have read ', '前一分句谓语：现在完成时', 'have + 过去分词 read，从现在回看阅读经历。'),
            ('it, ', '前一分句宾语', '指这份报告。'),
            ('so ', '并列连词', '所以，连接前面的阅读经历与后面现在能讨论的结果。'),
            ('I ', '后一分句主语', '现在能够讨论的人仍然是我。'),
            ('can discuss ', '后一分句谓语动词部分', 'can 与 discuss 一起表达“能够讨论”，同属一组完整谓语动词部分。'),
            ('it ', '后一分句宾语', '讨论的对象仍是报告。'),
            ('now.', '后一分句时间状语', '说明当前能讨论，是本例把过去阅读与现在相连的证据。'),
        )],
        [sentence(
            'When we reached the cinema, the film had already started.',
            '我们到电影院时，电影在那之前已经开始了。',
            ('When ', '时间从句引导词', '当……时，引出过去参照事件。'),
            ('we ', '从句主语', '到达的是我们。'),
            ('reached ', '从句谓语：一般过去时', '到达，给出过去参照点。'),
            ('the cinema, ', '从句宾语', '到达的地点：电影院；reach 后直接接这个对象。'),
            ('the film ', '主句主语', '开始的是电影。'),
            ('had already started.', '主句谓语动词部分及其状语', 'had started 构成过去完成时；already 插在其中表示“已经”，它本身是状语。电影开始早于到达。'),
        )],
    ],
}

for _kid, _guide in FOUNDATION_GUIDES.items():
    _guide['source'] = ('本次新写的基础精讲；沿用本课两则已有分步示范，并补充中文概念与句子拆解。'
                        '保留原知识点主题与编号；未经独立教师审校。')
    _guide['provenance'] = {
        'guide_origin': 'new_enrichment_20261001',
        'basis_lesson_id': _kid,
        'basis_sources': ['js/data/courseContent.js', 'js/data/knowledgeBase.js'],
        'worked_example_origin': 'recovered_visible_foundation_fragments',
        'worked_example_source': 'tools/content/teaching_guides_foundation_fragments.py',
        'preserved_example_fields': ['title', 'problem', 'steps', 'answer', 'transfer'],
        'preservation_scope': 'Exact copy of the current fragment source; stable 00659f3 equality excludes separately reviewed source clarifications.',
        'new_fields': ['hook', 'concepts', 'contrasts', 'pitfalls', 'recap', 'sentence_maps'],
        'historical_full_guide_recovery_claimed': False,
    }
