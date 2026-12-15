"""Original explain-first sentence construction and revision demonstrations.

Only the four existing WRITE IDs below are covered. Tasks, drafts, revisions,
and final paragraphs are original teaching material, not official exam texts
or unseen assessments. Primary references support the stated language rules,
not score guarantees. These guides have not received independent teacher review.
The reproducible guide builder imports this authored source.
"""

from .teaching_guides import concept, example, contrast, guide


WRITING_REVISION_GUIDES = {
    'WRITE-0012': guide(
        '修改不是把短句换成你不熟悉的长句。先问读者现在能否明白：发生什么、为什么、需要做什么？下面一起把两份简单初稿改成能用的段落，并解释每一处改动的用途。',
        [
            concept('先保住内容，再决定怎样说', '把题目给出的对象、时间、地点、目的和行动要求列出来。修改时可以换词序或合并重复信息，不能把“可能有帮助”改成“一定有效”，也不能为凑句型添加未给出的安排。信息准确比看起来复杂更重要。'),
            concept('三个检查方向，不是三处加分配额', '可以依次检查“意思具体吗、句子完整吗、关系清楚吗”。这不等于每篇必须各放一个非谓语、倒装和连接词，也没有“改三处固定多得两分”的保证。一个已经清楚的句子可以保留；需要改几处由问题决定。'),
            concept('把空泛评价换成可理解的内容', 'It is good. 语法完整，但读者不知道好在哪里。如果题目给出“教人缝纽扣”，就写 learn to sew on a button；不能无依据换成改变人生之类的夸张评价。常用词组成的具体句子也能把意思说好。'),
            concept('句式变化应当对应一种关系', 'and 可以合并同一个人做的同类动作；to do 可以交代行动目的；but 可以显出对照。先用中文说出关系再改写，不要见到两个短句就强行改成分词状语。短句、并列句和从句都有合适的位置。'),
            concept('两个版本都对时，看读者先需要什么', 'We will hold the workshop in Room 104. 先交代组织者；The workshop will be held in Room 104. 先交代活动。两句都能表达安排，主动不天然低级，被动也不天然加分。将未来安排缩成 Held on Saturday 时容易丢掉明确的时间表达，初学时保留 will be held 更便于核对。'),
        ],
        [
            example('邀请参加修补工作坊：让邀请具体、可执行', '''原创任务：给同学写一段邀请正文。学校修补工作坊定于周六下午两点在 104 室举行；志愿者会帮助参加者学习缝纽扣和补小裂口；请同学带一件旧衬衫，并在周四前告知能否参加。只使用这些安排。
简单初稿：Our school will hold a repair workshop. It will be in Room 104 at 2 p.m. on Saturday. It is good. You can learn to sew on a button. You can learn to repair a small tear. Volunteers will help you. Please come. Bring an old shirt. Tell me before Thursday.
读词提示：repair workshop＝修补工作坊；sew on a button＝缝上纽扣；tear 在这里是衣物的裂口。''', [
                ('诊断：不是句子短就错', '初稿的大部分句子都完整，时间地点也齐全。真正的问题是 It is good 没给出具体理由，You can learn 重复，Tell me 没明确需要回复什么，邀请的语气也可更自然。先解决这些具体问题，不计算“高级句”数量。'),
                ('把邀请目的与安排放到一起', "把开头改成 I'd like to invite you to our school's repair workshop in Room 104 at 2 p.m. on Saturday.。I'd like to invite you 明确“我想邀请你”；后面的地点、时间仍来自任务。若这句写起来不稳，也可以拆成 I'd like to invite you to our school's repair workshop. It will be in Room 104 at 2 p.m. on Saturday.，两种都成立。"),
                ('合并重复内容，不改变动作执行者', 'You can learn to sew on a button and repair a small tear with help from volunteers. 中，你学习、你修补，志愿者提供帮助。learn 后的 to 可以共同管 sew 和 repair；重复写 to repair 也正确。删掉空泛的 It is good，活动的具体用处已由两个技能说明。'),
                ('让读者知道接下来做什么', '保留独立的 Please bring an old shirt.，准备要求容易看清。把 Tell me before Thursday 改成 Please let me know before Thursday if you can join us.，说明回复期限和回复内容。本题要求周四之前，因此用 before Thursday；by Thursday 通常表示最迟周四，不能在严格期限下随意替换。这里 if 表示“是否”，不是重新设定活动的举行条件。'),
                ('回查原任务并解释修改效果', '逐项核对周六两点、104 室、两项技能、志愿者帮助、旧衬衫、周四前答复，均保留。段落更顺是因为目的明确、重复减少、行动要求完整，没有靠生僻词或强行倒装，也没有添加费用、名额等信息。'),
            ], "I'd like to invite you to our school's repair workshop in Room 104 at 2 p.m. on Saturday. You can learn to sew on a button and repair a small tear with help from volunteers. Please bring an old shirt. Please let me know before Thursday if you can join us.\n中文意思：我想邀请你参加学校周六下午两点在 104 室举行的修补工作坊。你可以在志愿者帮助下学习缝纽扣和补小裂口。请带一件旧衬衫，并在周四前告诉我能否参加。", '改另一封邀请时，先检查对方能不能决定参加并做好准备。若两个短句承担不同工作，例如介绍活动和提出携带要求，不必为了合并而把它们挤成一句。'),
            example('汇报图书角改进：把措施、目的和结果接起来', '''原创任务：给班级简报写一段活动汇报。班级图书角原有书架标签字小、难读；同学制作了大字标签并贴上；之后同学们找书花的时间减少。说明改进很简单，却使书架更好用。没有调查数字，不要编造百分比。
简单初稿：The writing on the shelf labels was small. It was hard to read. We made new labels. We used large letters. We put them up. Students spent less time looking for books. The change was simple. It made the shelves easier to use.
读词提示：shelf labels＝书架标签；writing 在这里指写出的文字；put them up＝把它们贴上；spend time doing＝花时间做某事。''', [
                ('诊断：信息齐全，关系还可以更清楚', '初稿没有必要被判成病文；八个短句逐项报告事实。可改之处是前两个句子说同一标签的两个特点，中间制作标签的办法分散，最后“简单”与“更好用”之间的对照没有突出。'),
                ('合并同一对象的两个特点', 'The writing on the shelf labels in our classroom library was small and hard to read. 中 was 同时连接 small 与 hard to read，都是对文字的描述。主语中心是 writing，不是离 was 较近的 labels；in our classroom library 交代范围，不能把一个班的观察扩大成全校结论。'),
                ('把制作办法和行动目的说在同一句', 'We made new labels with large letters to help students find books. 中 with large letters 说明标签的字样，to help... 说明我们为什么做标签。不要写 Making new labels, books were easier to find.，做标签的是我们，不是 books。'),
                ('保留结果发生在措施之后', 'After we put them up, students spent less time looking for books. 用 After 明确先贴标签、后观察找书时间减少。若只写 Students found books faster，基本意思也可表达，但这里保留 spent less time 与任务提供的观察更直接对应。'),
                ('用对照收尾并检查语气', 'The change was simple, but it made the shelves easier to use. 两边是完整分句，but 前加逗号，突出“小改动也有实际帮助”。没有写彻底解决找书问题，也没有把学生更方便说成分数提高。改动改变的是信息组织，不是事实强度。'),
            ], 'The writing on the shelf labels in our classroom library was small and hard to read. We made new labels with large letters to help students find books. After we put them up, students spent less time looking for books. The change was simple, but it made the shelves easier to use.\n中文意思：班级图书角的书架标签字小、难读。我们制作了大字标签，帮助同学找书。贴好后，同学们找书花的时间减少了。改动很简单，却使书架更好用了。', '检查活动汇报时，分别指出问题、措施、结果的证据。若只有打算、还没有结果，就用目的或预期表达，不能照抄这里的过去时结果句。'),
        ],
        [
            contrast('It is good.：正确但没有解释好在哪里', 'You can learn to sew on a button.：告诉读者实际能学什么', '修改价值来自内容更具体；不是把 good 换成任意长单词。'),
            contrast('We will hold the workshop in Room 104.：从组织者说起', 'The workshop will be held in Room 104.：从活动说起', '两种形式均可用；根据已知话题和需要强调的信息选择，保留未来安排。'),
            contrast('We made labels to help students find books.：行动目的', 'Students spent less time looking for books.：已观察到的结果', '想达到某个目的不等于已经实现；改写不能把两者互换。'),
        ],
        ['不要用“恰好三处升级”“一个倒装固定加分”等说法代替实际内容检查。', '不要把清楚的短句一律判为低水平；独立的行动要求常值得单独成句。', '不要为了塞进分词或连接词，改错主语、时间、因果或信息范围。', '没有数据就不编数据，没有承诺就不新增承诺；语言润色不能制造事实。'],
        ['先核对信息，再修完整句，最后调整重复和关系。', '每改一处，都能说清它帮助读者理解什么。', '两个版本都正确时，可以选你能稳定写对、最贴合用途的一个。'],
        [
            {'text': 'We', 'role': '主语', 'note': '制作标签、希望帮助同学的是我们'},
            {'text': 'made', 'role': '谓语', 'note': '承担制作事件的过去时'},
            {'text': 'new labels with large letters', 'role': '宾语及修饰', 'note': '制作什么；字样是什么样'},
            {'text': 'to help students find books', 'role': '目的状语', 'note': '为什么制作；不单独保证目的已经实现'},
        ],
    ),

    'WRITE-0013': guide(
        '先不用把五个字母组合背熟。写一句话，就像交代一个小场景：谁、做什么或怎样、动作还需要补什么？先让下面两份初稿里的句子站稳，再看它们属于哪种骨架。',
        [
            concept('主语和谓语：先找到这句话的中心', 'The visitors arrived. 中 visitors 是来的人，arrived 陈述动作并带过去时。The room was quiet. 中 was quiet 陈述房间的状态。普通陈述句需要能成立的主谓结构；但 Please wait. 是祈使句，主语 you 通常不写出来，不能因此判为残句。'),
            concept('前三种骨架：动作自己够用、带对象、说明状态', '主谓：The visitors arrived.；主谓宾：We welcomed the visitors.；主系表：The room was quiet.。quiet 说明 room 怎么样，不是被 was 作用的对象。描写“感到平静”用 felt calm；“平静地说话”用 spoke calmly，后者的副词说明说话方式。'),
            concept('另外两种骨架：给谁什么，或使谁怎样', 'The guide gave us a map. 是主谓双宾：us 是接收者，a map 是所给事物。The map made the route clear. 是主谓宾宾补：clear 说明 route 的状态。检验区别：route 可以是 clear，us 不是 a map。动词能接什么要按具体用法判断，不能任意套格子。'),
            concept('数句子里的动词，不等于发现错误', 'We opened the box and checked the tools. 有 and 连接两个动作，正确。When we arrived, the guide smiled. 两个分句各有谓语，也正确。问题是 We opened the box checked the tools. 这样缺少连接关系；还可分成两句，而不必把第二个动词一律改成非谓语。'),
            concept('主语也可以是“一件事”', 'Reading a short passage aloud helps me practise. 的主语是 Reading a short passage aloud 整块；中心意思是“朗读一小段文章这件事”。reading 在这里不承担整句时态，helps 才是谓语。这种表示一项活动的主语通常按单数处理；不能因为 passage 外又见到 reading，就以为句子有两个冲突的谓语。'),
            concept('五种句型是入门地图，不是万能边界', '有些动词还需要地点等成分，如 put the bag on the chair，不能只留下 put the bag。系动词后也不限于形容词，还可接名词或地点表达。学句型的目的，是发现本句动词需要的成分是否齐全，而不是把所有英语硬塞进五种格式。'),
        ],
        [
            example('把一次展览参观写清楚：五种骨架各做什么', '''原创任务：为班级简报写一段过去发生的参观经历。上周五同学到达学校展览室；房间安静；同学查看模型；导览员给每人一张地图；地图让参观路线更清楚；同学礼貌致谢。
简单初稿：We arrived last Friday. The exhibition room very quiet. We looked at the models. The guide gave a map. The map made the route clearly. We thanked the guide polite.
读词提示：exhibition room＝展览室；model＝模型；route＝路线。''', [
                ('诊断：逐句问缺什么、修饰谁', 'The exhibition room very quiet 缺少陈述状态的 was。The guide gave a map 在特定上下文并非一概不成立，但这里没有交代题目要求的“每人一张”。clearly 错把路线状态写成副词；polite 错把致谢方式写成形容词。首句还可以补上到达的具体地点。'),
                ('写稳主谓和主系表', 'We arrived at the school exhibition room last Friday. 中 arrived 不直接接 exhibition room 作宾语，要用 at 说明地点。The room was very quiet. 是主语 The room + 系动词 was + 表语 very quiet。quiet 描写房间，不需要改成 quietly。'),
                ('补齐动作对象和接收者', 'We looked at the models. 保留原句；look at 是看某物的搭配，不删 at。The guide gave each of us a map. 中 each of us＝我们每个人，是接收者；a map＝给出的物品。也可写 The guide gave a map to each of us.，意思同样清楚。'),
                ('区分宾语补足语与动作方式', 'The map made the route clear. 中 clear 描写 route，能理解为 the route was clear，因此用形容词。We thanked the guide politely. 中 politely 修饰 thanked，表示如何道谢；不是说导览员是什么样的人。'),
                ('整段回读，确认不是为了凑句型', '按到达、环境、观看、导览帮助、致谢排列，过去时间由 arrived、was、looked、gave、made、thanked 表达。段落保留必要的短句；句型名称帮助解释错误，不要求每篇作文刻意集齐五种句型。'),
            ], 'We arrived at the school exhibition room last Friday. The room was very quiet. We looked at the models. The guide gave each of us a map. The map made the route clear. We thanked the guide politely.\n中文意思：上周五我们来到学校展览室，室内很安静。我们看了模型。导览员给我们每人一张地图，地图让路线更清楚。我们礼貌地向导览员道了谢。', '遇到形容词和副词选择，先指出它说明谁：quiet 说房间，clear 说路线，politely 说致谢方式。遇到名词连续出现，则检查是“接收者＋物品”，还是“对象＋对它的说明”。'),
            example('写一个可执行的阅读计划：非谓语主语也要有谓语', '''原创任务：给学习伙伴写一段自己的英语阅读计划。每天晚饭后读一篇短文；用铅笔标出不懂的句子；第二天向老师请教；朗读短文帮助练习；希望先把句子读明白。这里是在介绍自己的安排，不要求保证成绩变化。
简单初稿：Read a short passage after dinner every day. I marking difficult sentences with a pencil. The next day I ask my teacher about them. Reading aloud help me practise. I want understand the sentences first.
读词提示：passage＝短文；mark＝标出；practise＝练习。''', [
                ('诊断：先看任务中的说话人', '开头 Read... 本身是合法祈使句，但像在命令读者，不是介绍“我的计划”。I marking... 没有能独立承担时态的谓语；help 应与 Reading aloud 这一活动主语配合；want 后表达想做某事需要 to understand。这里要同时修意思与形式。'),
                ('把自己的计划写成完整陈述', '改为 I plan to read a short passage after dinner every day.。I 是主语，plan 是谓语；to read 说明计划做什么。不能写 I plan read，也不能因看见 plan 和 read 就说“一句两个动词一定错”。'),
                ('选择与计划相符的谓语形式', '后续用 I will mark difficult sentences with a pencil and ask my teacher about them the next day.。will 后 mark、ask 都用原形，共享 will；and 给两个动作建立了连接。也可以分写 I will mark ... . I will ask ... .，信息一样清楚，合并只是减少重复。'),
                ('把“一项活动”整个当作主语', 'Reading a short passage aloud helps me practise. 中 Reading a short passage aloud 是一个活动整体，helps 用单数形式。Reading 不能单独充当 I 后面的谓语；但它能在这里领出主语。若写 I am reading a short passage aloud.，am reading 则是描述当前过程的完整谓语，意思已经改变。'),
                ('修正愿望表达并回读承诺强度', '末句改为 I want to understand the sentences first.。want to 表想做，understand 仍用原形。整段说明自己的计划和朗读的练习用途，没有声称每天朗读就一定提高某个分数；修改也没有把计划偷换成已经坚持多年的习惯。'),
            ], 'I plan to read a short passage after dinner every day. I will mark difficult sentences with a pencil and ask my teacher about them the next day. Reading a short passage aloud helps me practise. I want to understand the sentences first.\n中文意思：我计划每天晚饭后读一篇短文。我会用铅笔标出难句，第二天向老师请教。朗读一小段文章能帮助我练习。我想先把句子弄明白。', '看见 -ing 时先问它在做什么工作：作主语、作修饰，还是和 be 一起构成谓语。只看词尾无法决定句子是否完整；先把整块主语和完整谓语分别圈出来。'),
        ],
        [
            contrast('The guide gave us a map.：us 是接收者，map 是物品', 'The map made the route clear.：clear 描写 route', '双宾语是两个对象，宾补则对前面的对象作补充说明。'),
            contrast('The room was quiet.：quiet 说明房间的状态', 'We spoke quietly.：quietly 说明说话方式', '形容词或副词由语法工作决定，不按中文里有没有“地”机械选择。'),
            contrast('I will mark the sentence and ask the teacher.：and 连接两项动作', 'When I find a difficult sentence, I ask the teacher.：从句与主句各有谓语', '一句可含并列动作或多个分句；错误在连接或结构不成立，而非动词总数超过一。'),
            contrast('Reading aloud helps me practise.：朗读这件事作主语', 'I am reading aloud.：am reading 陈述我正在朗读', '同一 -ing 形式可以担任不同工作；要连同周围结构一起看。'),
        ],
        ['不要把“一句只能有一个谓语”当作普遍规则；先检查并列和从句边界。', '不要把 I studying 当作完整陈述；需要 I study 或 I am studying，按要表达的意思选。', '不要把 Please sit down. 误判为缺主语的病句；它是通常省略 you 的祈使句。', '不要让五种句型遮住动词的实际搭配，如 look at、put something somewhere。', '同一过去事件中的 was...and help... 常需要 helped，问题可能是时态不匹配，不能把所有动词错误都统称为主谓不一致。'],
        ['先确定谁或什么作主语，再找完整谓语，最后补动词需要的成分。', '判断后面的词是在说动作对象、主语状态、宾语状态，还是动作方式。', '改完能用中文准确复述，并说明每个动词为什么放在这里。'],
        [
            {'text': 'Reading a short passage aloud', 'role': '主语', 'note': '整块表示一项活动；a short passage 是 reading 的对象'},
            {'text': 'helps', 'role': '主句谓语', 'note': '一般现在时；与这一活动主语配合用单数'},
            {'text': 'me', 'role': '宾语', 'note': '受到帮助的人'},
            {'text': 'practise', 'role': '宾语补足语', 'note': '补充说明 me 去做什么；help me practise / help me to practise 均可'},
        ],
    ),

    'WRITE-0018': guide(
        '分词合并最容易丢掉的是“谁在做”和“先后关系”。先把两个完整句子的意思讲清楚，再决定能不能省掉一个主语。下面两段会保留不能省的地方，不要求你每篇使用固定数量的分词。',
        [
            concept('先找主事件，再给附加动作找主人', '本课处理没有单独主语的普通分词状语。Seeing a child at the door, I stopped. 里，看到孩子的是主句主语 I。所谓“逻辑主语”，就是在意思上做这个动作或处于这种状态的人、物；不要只看两个句子有没有同一个代词。带独立主体的其他结构不按这一步直接处理。'),
            concept('现在分词不等于现在，也不只表示同时', 'Walking beside the river, I noticed a boat. 的时间由 noticed 的过去时和上下文决定。-ing 状语可交代背景、原因、紧接的反应等；不能把所有它连接的动作都翻成“同时”。如果时间或因果容易误读，保留 while、after、because 引导的完整从句通常更清楚。'),
            concept('过去分词不是“动作已完成”的通用开关', 'Encouraged by her partner, Mei tried again. 中 Mei 是受到鼓励的人，过去分词保留被动关系。Mei 主动完成介绍后离开，不能写 Finished her introduction, Mei left.；可用 After she finished her introduction, Mei left. 或 Having finished her introduction, Mei left.。'),
            concept('先发生：可用完成分词，也可保留明确从句', 'Having checked the list, we opened the door. 把核对完成放在开门之前；After we checked the list, we opened the door. 同样成立，并且把时间关系直接说出来。having done 不表示“很久以前”，也不负责整句的过去时；不需要把每个先发生动作都强制变成完成分词。'),
            concept('主体不同、关系太多时，保留主语很有价值', 'After the bell rang, we entered the room. 的 rang 属于 bell，entered 属于 we，不能省成 Ringing, we entered the room. 来表达相同意思。省略让句子紧凑，但明确的连接词和主语能避免把动作分错人。'),
        ],
        [
            example('走廊里遇到迷路的新生：先查每个动作是谁做', '''原创任务：写一段过去的校园小事。你走向美术教室时，看见楼梯旁的一名新生；她看起来迷路了；你停下并询问她是否需要帮助；她给你看课程表；你带她到教室。不要增加她哭泣、迟到等情节。
简单初稿：I was walking to the art room. I saw a new student near the stairs. She looked lost. I stopped and asked if she needed help. She showed me her timetable. I took her to the classroom.
读词提示：stairs＝楼梯；looked lost＝看起来迷路了；timetable＝课程表。''', [
                ('诊断：可合并的是背景，不是所有相邻句', '初稿语法完整。前两句主语都是 I，走向教室是看到新生时的背景，可以结合。She looked lost 的主语却是新生；若机械写成 Looking lost, I stopped...，就变成我看起来迷路。先标主人，再谈简洁。'),
                ('把自己的背景动作接到自己的主句', '改为 While walking to the art room, I saw a new student near the stairs.。walking 的执行者仍是 I，While 保留“在走的过程中”的意思，saw 承担主句过去时。While I was walking... 也完全正确；缩略形式只减少可恢复的信息。'),
                ('保留新生的主语，并说明反应关系', '把中间两句写成 She looked lost, so I stopped and asked if she needed help.。She 管 looked，I 管 stopped 和 asked；so 说明看到她迷路后的反应。不能换成 Looking lost, I...，也不必为了使用分词把她改成叙述者。'),
                ('最后两项动作由不同人完成', 'She showed me her timetable, and I took her to the classroom. 两个完整分句用逗号和 and 连接。展示的是她，带路的是我；保留 I 正是为了防止读者误认主人。只用一个逗号硬接两句不合本课采用的常规书面标点。'),
                ('比较两种正确版本，并解释修改所得', '第一句也可写 Walking to the art room, I saw...，在此语境中仍可理解；保留 While 对初学者更明确。整段只在适合的位置使用了一处分词背景，其他地方保留主语；效果是读者更容易沿“背景→发现→帮助”读下去，而非完成某个句型配额。'),
            ], 'While walking to the art room, I saw a new student near the stairs. She looked lost, so I stopped and asked if she needed help. She showed me her timetable, and I took her to the classroom.\n中文意思：我走向美术教室时，看见楼梯旁有一名新生。她看起来迷路了，于是我停下来问她是否需要帮助。她给我看了课程表，我带她到了教室。', '改写前用箭头配对“walking→I、looked lost→she、showed→she、took→I”。动作主体一变，就重新检查能否省略；保留一个清楚的完整从句也是好选择。'),
            example('完成介绍后再去帮忙：被动与先完成不能混为一谈', '''原创任务：写一段展览准备经历。Mei 起初紧张；搭档鼓励她；她又练习了一遍介绍；完成这次练习后，她把笔记放下；随后她帮助搭档整理桌子。所有动作已经发生。
简单初稿：Mei felt nervous. Her partner encouraged her. She practised her introduction again. She finished the practice. She put her notes down. She helped her partner tidy the table.
读词提示：introduction＝介绍词；encourage＝鼓励；tidy the table＝整理桌子。''', [
                ('诊断：三种关系要分开', 'felt nervous 是 Mei 的状态；encouraged 的执行者是 partner，接受者是 Mei；完成练习先于放下笔记。初稿短却清楚，改写只能在保留这三层关系的前提下减少重复。不能因为几件事都发生在过去，就全部选过去分词。'),
                ('先保留开头的完整状态句', 'Mei felt nervous. 已经完整，不需要为了增加分词把 felt 随意写成 felted，也不用把 felt nervous 误当成被动。felt 在这里是系动词，nervous 描写 Mei 的感受。'),
                ('把鼓励转换成以 Mei 为中心的被动背景', '先还原为 Mei was encouraged by her partner.，再合并为 Encouraged by her partner, she practised her introduction again.。encouraged 的逻辑主体是 she＝Mei；她是被鼓励者。若写 Encouraging her partner, she...，会变成 Mei 鼓励搭档，方向反了。'),
                ('表示主动先完成，不丢掉执行者', 'Having finished the practice, she put her notes down. 表示她先完成练习，再放下笔记。finish 的执行者是她，所以用 having finished；Finished the practice, she... 不能表达此处的主动关系。也可写 After she finished the practice, she put her notes down.，后者把先后明说，更适合想避免复杂形式时使用。'),
                ('保留最后一个推进动作并回查', 'Then she helped her partner tidy the table. 独立推进下一步，Then 说明顺序。最终段落用 encouraged 交代被动背景、having finished 交代主动先完成；这两处各有用途，并不是因为本题要求凑两处。人物角色、完成顺序和情节范围均未改变。'),
            ], 'Mei felt nervous. Encouraged by her partner, she practised her introduction again. Having finished the practice, she put her notes down. Then she helped her partner tidy the table.\n中文意思：Mei 感到紧张。在搭档的鼓励下，她又练习了一遍介绍词。完成练习后，她放下笔记，接着帮助搭档整理桌子。', '把分词部分展开成完整句自查：谁 was encouraged？谁 finished？如果展开后角色或先后变了，就退回完整从句再改。分词不是必须使用的装饰，展开版本也可直接用于写作。'),
        ],
        [
            contrast('Encouraged by her partner, Mei tried again.：Mei 受到鼓励', 'Encouraging her partner, Mei smiled.：Mei 在鼓励别人', '相差一个形式，施事和受事关系就变了；不能只看两句是否都讲过去。'),
            contrast('Having finished the practice, she put her notes down.：主动先完成', 'After she finished the practice, she put her notes down.：完整时间从句', '两句均可；前者更紧凑，后者更直观。不能用 Finished the practice 替代主动完成。'),
            contrast('While walking to the room, I saw a student.：walking 的人是 I', 'While I was walking to the room, the bell rang.：走路的是 I，响的是 bell', '主体不同仍可用完整从句；不能把第二句压成 Walking to the room, the bell rang.。'),
        ],
        ['不要把“发生在过去”或“已经做完”直接等同于过去分词作状语。', '不要把 She looked lost 改成 Looking lost, I stopped...；这会把迷路的人换掉。', '不要因两个句子主语相同就强制合并，时间、原因或条件关系仍需清楚。', '不要把分词片段单独当成完整陈述，如 Having finished the practice. 后面还需要主句。', '不要把普通无主语分词状语的检查办法扩大成所有非谓语结构的绝对规则。'],
        ['先说出主事件，再找每个附加动作的主人。', '主动、被动、先后是不同问题，分开判断。', '把分词展开后能保留原意，再决定紧凑是否比明确更适合这里。'],
        [
            {'text': 'Encouraged by her partner,', 'role': '分词状语', 'note': 'Mei 是被鼓励者；by her partner 保留鼓励来源'},
            {'text': 'she', 'role': '主句主语', 'note': '指前文 Mei，也是 encouraged 所描述的人'},
            {'text': 'practised', 'role': '主句谓语', 'note': '承担过去时，说明主要动作'},
            {'text': 'her introduction again', 'role': '宾语及状语', 'note': '练习什么；again 说明又一次'},
        ],
    ),

    'WRITE-0039': guide(
        'and、but、or、so 很常见，却会改变读者理解两件事的方式。先把“补充、转折、选择、结果”讲明白，再连句子；句子变长本身不是目标。下面从两份真实用途的简单初稿看起。',
        [
            concept('先决定关系，再决定连接词', 'and 常补充或顺接；but 突出对照；or 给出选择；so 表示前一情况引出后一结果。若实际没有原因，就不能为显得流畅随意加 so。两句话也可以保持独立，尤其是它们各自承担清楚的通知要求时。'),
            concept('并列可以连动作，也可以连完整分句', 'We sorted the books and put them on the shelves. 共享主语 We，两个动作由 and 连接。The books were ready, but the labels were missing. 两边各有主语和谓语。这里并不要求两句主语相同，关键是各部分结构成立，关系合理。'),
            concept('让列举成分能放进同一个位置', 'You can read a poem, tell a story or show a drawing. 中 can 后面三个部分都从动词原形开始，可各自放入 You can ___。如果第三项写成 showing a drawing，它就不能直接接在 You can 后面。平行检查不等于机械要求每个短语字数相同。'),
            concept('连接范围决定标点与省略', '两个完整独立分句用 and/but/or/so 连接时，本课采用逗号加连词的常规书面写法。同一主语下的两个短动词短语一般不在 and 前加逗号。三个简单项目的末项前可写逗号，也可不写，只要清楚一致。however 不能像 but 一样仅凭前面一个逗号连接两个完整句。'),
            concept('not only...but also 用来强调，不是必用装饰', 'We not only sorted the books but also repaired the torn covers. 强调后一项也完成，两个动词短语位置相应。若把 not only 提到分句开头，Not only did we sort the books, but we also repaired the torn covers. 前半用 did we sort，后半正常语序；did 后 sort 用原形。只是普通补充时，and 更简洁。'),
            concept('位置规则要看作用范围，别见句首就倒装', 'Not only the students but also the teachers helped. 中 not only...but also 连接的是主语里的两组人，helped 仍放在整个主语后；没有把否定副词状语移到分句开头，不能套 did the students... 的倒装。初学时先稳定使用 We did A and B 或 We not only did A but also did B。'),
        ],
        [
            example('给志愿者写通知：行动、目的和转折的连接', '''原创任务：写一段图书交换活动的志愿者通知。活动周五下午三点开始；志愿者需两点半到图书馆，把书按主题分类并贴标签；一些封面旧，但书仍可读；活动之后，把剩下的书放回图书馆书架。提前到场是为了准备分类与标签。
简单初稿：The book swap starts at 3 p.m. on Friday. Volunteers should arrive at the library at 2:30. Volunteers should sort the books by topic. Volunteers should label them. Some covers are old. The books are still readable. After the swap, volunteers should put the remaining books back on the library shelves.
读词提示：book swap＝图书交换活动；sort by topic＝按主题分类；readable＝仍可阅读的；remaining＝剩下的。''', [
                ('诊断：不是每两个句子都用 and', '第二至四句重复 Volunteers should，而且任务已说明早到与准备有关。封面旧和还能读之间有对照。最后一句是活动后的单独要求，适合保留清楚的时间边界，不能与所有前文无限连成一个长句。'),
                ('用目的表达接上提前到场的工作', 'Volunteers should arrive at the library at 2:30 to sort the books by topic and label them. 中 to 后 sort 与 label 并列，都是志愿者要做的准备工作。不是说 label 主语是 books；them 指 books，是贴标签的对象。'),
                ('给两个完整分句选择转折', 'Some covers are old, but the books are still readable.：Some covers / are old 与 the books / are still readable 各自完整，but 突出旧封面不妨碍阅读。若用 and，语法也可成立，但只并列报告两件事，对照意味较弱；so 则会误称封面旧导致可阅读。'),
                ('保留独立的时间与收尾要求', '开头 The book swap starts at 3 p.m. on Friday. 清楚公布已安排的开始时间。结尾 After the swap, please put the remaining books back on the library shelves. 用祈使句直接说明收尾工作，please 后仍用 put 原形。'),
                ('核对并列范围并解释修改效果', 'sort the books by topic 和 label them 都能接在 to 后；but 连接的则是两个完整分句，不能按同一个单位数单词。修改消除了重复的 Volunteers should，显出准备目的和封面对照，同时让活动后的要求单独可见。'),
            ], 'The book swap starts at 3 p.m. on Friday. Volunteers should arrive at the library at 2:30 to sort the books by topic and label them. Some covers are old, but the books are still readable. After the swap, please put the remaining books back on the library shelves.\n中文意思：图书交换活动周五下午三点开始。志愿者应两点半到图书馆，按主题分类并给书贴标签。有些封面旧了，但书仍可阅读。活动后，请把剩下的书放回图书馆书架。', '先给每个连接词画括号，指出它连接的是词、动作短语还是完整分句。若想表达的关系改变，选择也要变；不要把 but 当成语法上比 and 更高级的替换词。'),
            example('介绍故事社活动：列举平行，强调有边界', '''原创任务：向新同学介绍故事社。成员可以朗读一首诗、讲一个故事或展示一幅画；可以独自参加，也可和朋友一起参加；上周新成员既分享了作品，也互相给了建议；一些新成员紧张，因此每人先做了简短的自我介绍再开始活动。用这段经历说明活动方式，不新增获奖或成绩承诺。
简单初稿：At our story club, you can read a poem, tell a story and showing a drawing. You can come alone. You can come with a friend. Last week, new members shared their work. They also gave each other suggestions. Some new members felt nervous. Everyone gave a short introduction before the activity.
读词提示：share their work＝分享作品；give each other suggestions＝互相给建议；come alone＝独自来。''', [
                ('诊断：先修不能套回原位的项目', 'You can read a poem 和 You can tell a story 都成立；You can showing a drawing 的 showing 不能直接接在 can 后。先把第三项修成原形。原稿的 and 可以列出几种允许的活动，并不一定要求全部参加；但任务着重提供选择，用 or 能把这个意思说得更明确。'),
                ('把三个项目写成可替换的动词短语', 'At our story club, you can read a poem, tell a story or show a drawing. 每项都能接在 you can 后，or 标出选择。也可写 read a poem, tell a story, or show a drawing；末项前的逗号是可采用的书写风格，不决定哪种活动可以选择。'),
                ('合并参加方式，避免无意义重复', 'You can come alone or with a friend. 中 come 共享，alone 与 with a friend 都说明参加方式。两者外形不同但语法工作能对应，不必把“平行”误解成词性、词数和外观完全一样。'),
                ('给过去的两项收获选一种语气', 'Last week, new members not only shared their work but also gave each other suggestions. 将 shared... 与 gave... 并列，强调除了分享还有互相建议。若只想平实陈述，写 shared their work and gave each other suggestions 同样正确；两种都没有倒装。'),
                ('把紧张和简短介绍之间的关系说明白', 'Some new members felt nervous, so everyone gave a short introduction before the activity. 前后为两个完整分句，so 表达任务已给出的回应关系。若原任务只给两个事实、没说明因果，就不能擅自用 so 推出原因。最终把这一句放在分享经历之前，并在这里加 Last week，让读者按先介绍、后分享的顺序读。'),
                ('比较可选倒装，再回到可用段落', '强调版本也可改成 Not only did new members share their work, but they also gave each other suggestions.。did 前置后 share 用原形，gave 所在后半正常语序。原来的句中版本已够清楚，最终段落保留它，顺接前一句的过去时间；修改带来的是选择关系、列举结构和经历顺序的清晰，不是倒装数量达标。'),
            ], 'At our story club, you can read a poem, tell a story or show a drawing. You can come alone or with a friend. Last week, some new members felt nervous, so everyone gave a short introduction before the activity. The new members not only shared their work but also gave each other suggestions.\n中文意思：在故事社，你可以朗读一首诗、讲一个故事或展示一幅画，可以独自来，也可以和朋友一起来。上周，有些新成员紧张，因此每个人在活动前先做了简短的自我介绍。新成员们不仅分享了作品，还互相给了建议。', '检查列举时，把每一项分别放回共同开头；检查 not only...but also 时，先确定强调的是两个动作还是两组主语。若强调没有实际用途，换回 and 并不降低表达质量。'),
        ],
        [
            contrast('We checked the books and labelled them.：共享主语的动作', 'We checked the books, and the librarian counted them.：主语不同的分句', '两种并列都成立；不同主语需要保留，以免把动作归错人。'),
            contrast('The cover is old, but the pages are clear.：用 but 连接两句', 'The cover is old. However, the pages are clear.：however 在下一句中衔接', 'however 不是并列连词；也可用分号连接，不能直接把 but 换成 however 而仍只留一个逗号。'),
            contrast('We not only shared stories but also exchanged advice.：句中强调', 'Not only did we share stories, but we also exchanged advice.：前半分句倒装', '前者不倒装，后者 did 后用 share；选择由语气和掌握程度决定。'),
            contrast('Not only the students but also the teachers helped.：两组人作主语', 'Not only did the students help, but they also brought materials.：强调两个动作', '看到句首 not only，仍要先判它连接什么；主语成分内的关联结构不触发这类倒装。'),
        ],
        ['不要用一个逗号代替两个完整分句之间需要的句号、分号或连词。', '不要把所有重复或拖长都说成语法错误；有些句子语法成立，只是可以更简洁。', '不要按“看起来完全同形”机械检查平行；先看成分能否承担相应工作。', '不要把 and、but、or、so 随意互换，或为凑衔接制造不存在的因果。', '不要把所有 not only 句子都倒装，也不要写 did shared。'],
        ['先确定意思关系，再选择连接词。', '圈出连接范围，分别核对主语、谓语、共同开头和标点。', '并列让关系清楚才值得用；两句保持独立也可以是合适的写法。'],
        [
            {'text': 'Some covers are old,', 'role': '第一独立分句', 'note': 'Some covers 是主语，are old 陈述封面状态'},
            {'text': 'but', 'role': '并列连词', 'note': '突出封面旧与仍可阅读之间的对照'},
            {'text': 'the books', 'role': '第二分句主语', 'note': '下一项陈述谈整本书，不把主语省掉'},
            {'text': 'are still readable.', 'role': '第二分句谓语部分', 'note': '说明书仍能阅读；与前句合成并列句'},
        ],
    ),
}


WRITING_REVISION_SOURCES = [
    {
        'title': 'Cambridge English Grammar Today · Objects',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/objects',
        'scope': 'WRITE-0013：动词与宾语、双宾语及系动词后补充说明的区别；所有场景与例句原创。',
    },
    {
        'title': 'Cambridge English Grammar Today · Complements',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/complements',
        'scope': 'WRITE-0013：表语、宾语补足语，以及 put 等动词不能省略必要成分的边界。',
    },
    {
        'title': "British Council · '-ing' forms",
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/ing-forms',
        'scope': 'WRITE-0013：-ing 形式作活动主语，与 be + -ing 构成谓语的不同职能。',
    },
    {
        'title': 'British Council · Participle clauses',
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/c1/participle-clauses',
        'scope': 'WRITE-0012、WRITE-0018：普通分词状语与主句主体的对应、主动被动、完成分词及时间依赖语境；不以该页支持固定句式数量或评分承诺。',
    },
    {
        'title': 'Purdue OWL · Parallel Structure',
        'url': 'https://owl.purdue.edu/owl/general_writing/mechanics/parallel_structure.html',
        'scope': 'WRITE-0012、WRITE-0039：并列项目按相应语法工作组织，原形动作列举及不定式 to 的可共享用法；本课未照搬网页示例。',
    },
    {
        'title': 'Purdue OWL · Commas vs. Semicolons in Compound Sentences',
        'url': 'https://owl.purdue.edu/owl/general_writing/punctuation/commas/commas_vs_semicolons.html',
        'scope': 'WRITE-0013、WRITE-0039：完整独立分句的常规连接方式，以及 however 与并列连词在标点上的区别。',
    },
    {
        'title': 'Cambridge English Grammar Today · Not only … but also',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/not-only-but-also',
        'scope': 'WRITE-0039：句中关联结构与否定强调置于分句开头时的助动词倒装；没有助动词时使用 do/does/did。',
    },
    {
        'title': 'British Council · Inversion after negative adverbials',
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/c1/inversion-after-negative-adverbials',
        'scope': 'WRITE-0039：倒装规则针对前置否定副词状语，解释强调用途及助动词与主语的位置；不把词面上的句首 not only 当作充分条件。',
    },
]

WRITING_REVISION_SOURCES.append({
    'title': 'Cambridge English Grammar Today · By',
    'url': 'https://dictionary.cambridge.org/grammar/british-grammar/by',
    'scope': 'WRITE-0012：by 表示不晚于期限；严格的周四之前采用 before Thursday，保持原创任务的时间范围。',
})
