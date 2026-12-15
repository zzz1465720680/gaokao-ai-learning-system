from .common import fill,mcq,opened
QUESTIONS=[]
def f(kid,n,prompt,answer,why,accepted=None):
    QUESTIONS.append(fill(f'CX-{kid}-{n:02}',kid,prompt,answer,why,accepted))
def m(kid,n,prompt,options,answer,why):
    QUESTIONS.append(mcq(f'CX-{kid}-{n:02}',kid,prompt,options,answer,why))
def o(kid,n,prompt,answer,why,rubric):
    QUESTIONS.append(opened(f'CX-{kid}-{n:02}',kid,prompt,answer,why,rubric))
m('GRAM-0001',1,'The new timetable made the journey easier. 其中 easier 的句子功能是什么？',['宾语补足语','直接宾语','主语','状语'],'宾语补足语','make +宾语the journey+宾补easier；easier说明旅程变得怎样，不是第二个物品宾语。')
m('GRAM-0001',2,'Mina sent her cousin a postcard. 哪种改写保留原意且语法正确？',['Mina sent a postcard to her cousin.','Mina sent her cousin to a postcard.','Mina sent a postcard her cousin to.','Mina sent to a postcard her cousin.'],'Mina sent a postcard to her cousin.','send sb sth 可改为send sth to sb，her cousin是间接宾语，postcard是直接宾语。')
m('GRAM-0002',1,'The proposal that the students discussed yesterday seems practical. 主句谓语部分是什么？',['seems','discussed','that','practical'],'seems','主语核心proposal，从句that...yesterday修饰它。seems是主句系动词，practical是表语。')
o('GRAM-0002',2,'划分主句主干，并说明 which 从句的修饰对象：The guide, which includes a map of the campus, helps new students find their classrooms.','主干：The guide helps new students find their classrooms. which从句修饰The guide；主句谓语helps。','helps后的宾语new students与宾补find their classrooms都是主干必需部分，不能一律删去。',['主句主语guide','主句谓语helps','保留宾语和宾补','明确which指guide'])
f('GRAM-0003',1,'The first plan was cheap, ___ it could not meet the safety requirements.（填一个并列连词）','but','低成本与不满足要求转折；yet同样可表达此关系。',['but','yet'])
f('GRAM-0003',2,'Read the instructions carefully, ___ you may put the parts together incorrectly.（填一个词，表示“否则”）','or','祈使句+or+陈述句，表示否则；and表示顺承不合语义。')
f('GRAM-0004',1,'At eight last night, I ___ (revise) my report when the lights went out.','was revising','at eight last night加when中断事件，过去某时正在进行was revising。')
f('GRAM-0004',2,'By the time the bus reached the station yesterday, the train ___ (leave).','had left','公交到站为过去锚点，火车此前已经离开，用过去完成。')
f('GRAM-0005',1,'Our science club usually ___ (meet) on Fridays.','meets','usually习惯性安排，一般现在；club单数第三人称。')
f('GRAM-0005',2,'We ___ (meet) the new coach after class yesterday.','met','yesterday明确过去，meet过去式met。')
f('GRAM-0006',1,'Please lower your voice. The students next door ___ (record) a dialogue now.','are recording','now及请求安静说明当前进行；students复数are。')
f('GRAM-0006',2,'While the teacher was explaining the diagram yesterday, I ___ (take) notes.','was taking','两个过去进行动作同时发生，was taking与was explaining平行。')
f('GRAM-0007',1,'I ___ (know) our neighbour since I was a child.','have known','since+过去起点延续至今；know状态动词通常不用进行时。')
f('GRAM-0007',2,'This is the first time that Leo ___ (speak) in front of such a large audience.','has spoken','This is the first time that从句常用现在完成；Leo单数has。')
f('GRAM-0008',1,'When I opened the email last night, I realised that I ___ (send) the wrong attachment earlier that day.','had sent','发送早于过去的意识到，过去完成had sent。')
f('GRAM-0008',2,'She ___ (finish) the draft before the editor called her yesterday.','had finished','以过去电话为参照强调此前已完成；finished在before已明确顺序时也可接受。',['had finished','finished'])
f('GRAM-0009',1,'Do not call me at ten tomorrow morning; I ___ (take) an exam then.（用将来进行时）','will be taking','未来某时正在进行：will be doing；then指明日十点。')
f('GRAM-0009',2,'The class starts at nine tomorrow. I ___ (arrive) before then.（用 will 表示将来的决定）','will arrive','will +动词原形；不能把时间表starts机械改为is starting才算对。')
f('GRAM-0010',1,'I moved here in 2024, and I ___ (live) here ever since.','have lived','前句过去事件，ever since连接到现在，用现在完成；have been living也合理。',['have lived','have been living'])
f('GRAM-0010',2,'The room was empty when we arrived yesterday; everyone ___ (go) home.','had gone','到达时已空，离开早于arrived，过去完成。')
f('GRAM-0011',1,'The damaged windows ___ (repair) by the workers last Tuesday.','were repaired','windows承受维修，过去时间last Tuesday，复数were repaired。')
f('GRAM-0011',2,'This material ___ (feel) soft even after several washes.','feels','feel此处连系动词，描述触感用主动形式；不可机械写is felt。')
f('GRAM-0012',1,'The final report must ___ (check) before it is sent.','be checked','report承受检查，must be+过去分词。')
f('GRAM-0012',2,'By now, all the tickets ___ (sell).（强调已经完成的售出结果）','have been sold','by now目前截止，tickets复数并承受出售，用现在完成被动。')
f('GRAM-0013',1,'Each of the students ___ (have) a copy of the revised map.','has','主语中心Each是单数，不受of students影响。')
f('GRAM-0013',2,'Neither the teacher nor the students ___ (be) available this afternoon.（用一般现在时）','are','neither...nor连接主语，此题按邻近students用are；避免看到teacher就用is。')
f('GRAM-0014',1,'The lights are off and the door is locked. They ___ have left.（填must / can / should中最恰当的一项，表达强推断）','must','must have done对过去的肯定推断；不是must do现在要求。')
f('GRAM-0014',2,'You ___ have seen Ella at the concert last night: she was on a flight throughout the performance.（填一个表示“不可能”的情态动词）','cannot','cannot/can’t/couldn’t have done表过去不可能；应核对证据涵盖整场演出。',['cannot',"can't",'could not',"couldn't"])
f('GRAM-0015',1,'If I had read the notice yesterday, I ___ (not miss) the meeting.','would not have missed','与过去相反：if had done，主句would have done；否定置于would后。',['would not have missed',"wouldn't have missed"])
f('GRAM-0015',2,'If I ___ (be) you, I would ask for clearer instructions.（正式书面语）','were','虚拟假设与现在事实相反，正式书面语if I were you。')
f('GRAM-0101',1,'The volunteers arrived early ___ (prepare) the room for the exhibition.','to prepare','arrived为谓语；prepare表示到达目的，用不定式。')
f('GRAM-0101',2,'The report ___ (publish) yesterday contains three recommendations.','published','contains是谓语；report承受publish，published后置修饰。')
f('GRAM-0102',1,'It is important ___ (check) the source before sharing a claim.','to check','It形式主语，to check...是真正主语。')
f('GRAM-0102',2,'Our next step is ___ (compare) the two versions carefully.（用不定式说明具体下一步）','to compare','不定式作表语说明step内容；不是一般行为爱好定义。')
f('GRAM-0103',1,'After discussing the options, we decided ___ (postpone) the trip.','to postpone','decide to do固定动词补足模式。')
f('GRAM-0103',2,'The team managed ___ (complete) the repairs before the rain began.','to complete','manage to do表示设法做成；不能用managed doing。')
f('GRAM-0104',1,'The teacher reminded us ___ (save) a copy before editing the file.','to save','remind sb to do，us为宾语，to save为宾补。')
f('GRAM-0104',2,'We were asked ___ (bring) our notebooks to the workshop.','to bring','ask sb to do被动为sb be asked to do，不省to。')
f('GRAM-0105',1,'She took the earlier bus ___ (avoid) the morning traffic.','to avoid','目的关系，为了避开用to avoid。')
f('GRAM-0105',2,'He hurried to the office, only ___ (find) that the meeting had been cancelled.','to find','only to do常表意外结果；不是目的，不能因末尾位置就全作目的状语。')
f('GRAM-0106',1,'We avoided ___ (make) a decision before checking the figures.','making','avoid后接动名词；不是avoid to make。')
f('GRAM-0106',2,'___ (Walk) to school gives me time to plan my day.','Walking','动名词短语作主语；To walk也语法成立，接受但解释泛指习惯通常用Walking。',['Walking','To walk'])
f('GRAM-0107',1,'I remember ___ (lock) the door before I left; I can picture myself turning the key.','locking','记得已经做过，用remember doing，后文回忆钥匙动作提供证据。')
f('GRAM-0107',2,'Please remember ___ (lock) the door when you leave later.','to lock','尚未发生的待办提醒，用remember to do。')
f('GRAM-0108',1,'The students ___ (wait) outside the hall are here for the debate.','waiting','students主动等待，waiting现在分词定语；主句谓语are。')
f('GRAM-0108',2,'Look at the water ___ (flow) under the bridge.','flowing','water与flow主动关系，flowing修饰water；不是因名词不可数而选-ing。')
f('GRAM-0109',1,'The suggestions ___ (collect) during the survey will be discussed tomorrow.','collected','suggestions承受collect，过去分词作定语；谓语will be discussed。')
f('GRAM-0109',2,'The path ___ (cover) with leaves was difficult to see.','covered','path与cover被动，covered with leaves作后置定语；此处不单靠过去时间词判断。')
f('GRAM-0110',1,'___ (Realise) that we were lost, we stopped to check the map.','Realising','逻辑主语we主动意识到，分词作原因状语；Realizing为美式拼写。',['Realising','Realizing'])
f('GRAM-0110',2,'___ (finish) all her work before noon, Ada was free to join the afternoon walk.（强调先完成）','Having finished','主动且先于主句动作，having done明确先后；不是所有-ing都表示同时进行。')
f('GRAM-0111',1,'___ (Encourage) by her friends, Nora entered the speech contest.','Encouraged','Nora承受鼓励，过去分词原因状语；和主语逻辑被动。')
f('GRAM-0111',2,'___ (Compare) with the old map, this version includes more places to rest.','Compared','compare this version with...，主语为被比较对象，用Compared with。')
m('GRAM-0112',1,'___ by a local artist, the poster attracted many visitors. 哪项适合？',['Designed','Designing','To designing','Designs'],'Designed','海报承受设计，主句有attracted，非谓语被动用Designed。')
m('GRAM-0112',2,'We opened the windows ___ some fresh air into the room. 哪项适合？',['to let','letting of','let','to letting'],'to let','开窗的目的，让空气进入，不定式to let。')
m('GRAM-0113',1,'哪一句避免了悬垂分词（动作的逻辑主语错位）？',['Walking into the room, I noticed an open window.','Walking into the room, an open window surprised me.','Having walked into the room, the window was open.','Entering the room, the window caught my attention.'],'Walking into the room, I noticed an open window.','Walking的执行者必须与句子主语I相符；其余句以window为主语却让窗执行走入动作。')
f('GRAM-0113',2,'I look forward to ___ (hear) your ideas.','hearing','look forward to中的to是介词，后接动名词，不是不定式标记。')
f('GRAM-0114',1,'Would you mind my ___ (open) the window?','opening','my为动名词逻辑主语，opening为动名词；也可口语me opening，但此题my已给出。')
f('GRAM-0114',2,'He denied ___ (copy) the report before submitting his own version.（用动名词完成式，明确动作先发生）','having copied','deny后动名词，先前已经发生可用having done；按题目要求完成式。')
f('GRAM-0201',1,'The bicycle ___ was left outside belongs to our teacher.（填关系代词）','that','先行词bicycle指物，从句缺主语，可that/which，不能省略。',['that','which'])
f('GRAM-0201',2,'The scientist ___ we interviewed yesterday explained the results clearly.（填关系代词）','whom','interviewed缺宾语，指人whom/who/that均可；作宾语时可省，但本题要求填词。',['whom','who','that'])
f('GRAM-0202',1,'This is the room in ___ the meeting took place.','which','介词in提前后接which指物，不可用that，不能重复where。')
f('GRAM-0202',2,'I remember the day ___ we first met.（填一个关系副词）','when','从句we first met主干完整，day作时间状语，用when；区别the day that we spent together中spent缺宾语。')
f('GRAM-0203',1,'___ surprised us was the care she put into every detail.','What','主语从句内部surprised缺主语，what兼连接与成分作用；that不能充当从句主语。')
f('GRAM-0203',2,'The fact ___ the bridge was closed changed our travel plans.','that','fact后的同位语从句内容完整，用that只起连接作用，非what。')
f('GRAM-0204',1,'We are discussing ___ to invite another speaker.（填一个词）','whether','whether to do固定结构；if不能直接引导to invite。')
f('GRAM-0204',2,'The plan depends on ___ enough volunteers are available.','whether','介词on后的宾语从句表达是否，用whether；此处标准用法不选if。')
f('GRAM-0205',1,'If the weather ___ (improve) tomorrow, we will hold the event outside.','improves','真实将来条件从句通常用一般现在代将来；主语weather单数。')
f('GRAM-0205',2,'I will send you a message as soon as I ___ (reach) the station.','reach','时间状语从句as soon as中一般现在表示将来；主句will send。')
f('GRAM-0206',1,'___ the task was difficult, the team did not give up.（填一个表示“虽然”的连词）','Although','让步关系用Although/Though；从句开头有although就不再接but。',['Although','Though'])
f('GRAM-0206',2,'We moved the activity indoors ___ heavy rain had been forecast.（填一个表示原因的连词）','because','主句行动的原因是预报大雨，because/since/as都可依语境表达原因。',['because','since','as'])
f('GRAM-0301',1,'She hopes to become ___ engineer after university.','an','engineer以元音音素起首，泛指职业用an。')
f('GRAM-0301',2,'We bought a map yesterday. ___ map includes several walking routes.','The','前句已引入a map，后句再次特指同一张地图用the。')
f('GRAM-0302',1,'I found ___ difficult to explain the diagram without an example.','it','find it adj to do，it形式宾语，真正宾语to explain。')
f('GRAM-0302',2,'The two plans differ, but each has ___ own advantages.','its','each单数，物的所有用its；it’s是it is缩写不对。')
f('GRAM-0303',1,'This route is twice as long ___ the other one.','as','倍数+as+原级+as；不要同时混用than。')
f('GRAM-0303',2,'The more carefully you check the evidence, the ___ (likely) you are to avoid an unsupported claim.','more likely','the+比较级,the+比较级，意思越认真越可能避免无证据主张。')
f('GRAM-0304',1,'The guide is intended ___ visitors who are new to the town.','for','be intended for sb 面向某类使用者。')
f('GRAM-0304',2,'Despite ___ (feel) nervous, she answered the questions clearly.','feeling','despite是介词后接名词或-ing，而although是连词后接从句。')
f('GRAM-0401',1,'Not until the next morning ___ we realise that the map was out of date.','did','Not until状语前置，主句部分倒装did+主语+原形；不是把until从句倒装。')
f('GRAM-0401',2,'Only after checking the records ___ she discover the mistake yesterday.','did','Only+状语置句首引起主句部分倒装；过去叙事did，discover保留原形。')
f('GRAM-0402',1,'It was the volunteer ___ noticed the error in the label.（强调人）','who','It was...who/that强调主语volunteer；人可以who或that。',['who','that'])
f('GRAM-0402',2,'It was on Monday ___ the revised notice was published.','that','强调时间状语on Monday，It was...that；不能见时间就填when。')
f('GRAM-0403',1,'If ___ (invite), I will attend the workshop.','invited','If I am invited的省略，主从主语一致，省I am，保留被动分词。')
f('GRAM-0403',2,'Weather ___ (permit), we will have the discussion outside.','permitting','Weather为独立主格逻辑主语，和permit主动关系；它不同于主句主语we，故不是悬垂。')
f('GRAM-0501',1,'The instructions explain the process ___ (clear).','clearly','修饰explain需副词clearly；不是看空前名词process就填形容词。')
f('GRAM-0501',2,'The team took ___ (responsible) for checking the equipment.','responsibility','take responsibility for，动词took后作宾语要名词。')

# Exact-ID revisions keep original question identity, order and accepted forms.
_GRAMMAR_REVISIONS = {
    'CX-GRAM-0005-02': {
        'prompt_suffix': '（用一般过去时，陈述昨天发生的会面）',
        'explain': '按题目要求用一般过去时，meet的过去式为met。yesterday只确定过去时间；若改为描述当时正在会面，were meeting也有语法依据，但不符合本题指定的观察角度。',
        'correction_note': '明确要求一般过去时，避免仅凭yesterday把其他合理的过去时态判为语法错误。',
    },
    'CX-GRAM-0006-02': {
        'accepted_additions': ['took'],
        'explain': 'was taking把记笔记呈现为当时正在进行的活动，与老师讲解的过程并行；took概括那段时间做了记笔记这件事，也符合语境。while表示时间重叠，并不强制主句使用进行时。',
        'correction_note': '补充接受took，并区分过程视角与整体叙述；while不自动决定两边都用进行时。',
    },
    'CX-GRAM-0008-01': {
        'accepted_additions': ['sent'],
        'explain': 'had sent明确把发送置于昨晚意识到错误之前，是本课的典型表达；sent也可接受，因为earlier that day已经交代先后。过去完成时突出过去参照点，不能把所有较早的过去动作都机械判为只能用过去完成时。',
        'correction_note': '补充接受sent；earlier that day已明确先后，had sent仍是突出过去参照点的参考答案。',
    },
    'CX-GRAM-0011-01': {
        'prompt_suffix': '（用一般过去时的被动语态，采用be + 过去分词结构，陈述维修已经完成）',
        'explain': 'windows承受维修，题目要求以一般过去时陈述完成的维修，所以采用题目指定的be + 过去分词结构were repaired。got repaired是有效但较口语的get被动，不符合本题明确指定的be结构；were being repaired描写当时维修正在进行，语法成立但改变了本题指定的完成视角；last Tuesday本身不能排除进行时。',
        'correction_note': '补充完成视角与一般过去时be被动的要求，区分were repaired、got repaired和were being repaired的结构与观察角度。',
    },
    'CX-GRAM-0011-02': {
        'prompt_suffix': '（用一般现在时描述材料的触感）',
        'explain': 'feel在此是描述触感的连系动词，按题目要求用一般现在时的主动形式feels；不可机械写is felt。felt可用于过去的触感，但本题已指定现在时。',
        'correction_note': '明确一般现在时的任务范围，避免把合理的过去叙述felt误说成语法错误。',
    },
    'CX-GRAM-0012-02': {
        'prompt': 'By now, all the tickets ___ (sell).（用现在完成时的被动语态，采用have/has been + 过去分词结构，强调已经完成的售出结果）',
        'explain': '题目指定现在完成时的have/has been + 过去分词被动结构，tickets为复数，用have been sold表达截至现在已完成的售出结果。sell也可不及物地表示商品售出，have sold并非一概错误，但不符合本题指定的被动形式。',
        'correction_note': '明确要求现在完成时被动；仅有售出结果这一含义，并不足以排除sell的不及物用法。',
    },
    'CX-GRAM-0013-01': {
        'prompt_suffix': '（用一般现在时）',
        'explain': '主语中心Each是单数，不受of the students影响；按题目指定的一般现在时，用has。had用于过去情况，不是本题要求的时态。',
        'correction_note': '明确一般现在时，使本题检验Each的单数一致关系，而不要求猜测叙述时间。',
    },
    'CX-GRAM-0015-01': {
        'prompt_suffix': '（用would表达过去假设中确定会出现的结果）',
        'explain': '题目指定用would表达未实现的过去假设结果：if had done，主句would have done；否定为would not have missed或wouldn’t have missed。might not have missed表示较不确定的可能结果，也能构成条件句，但不是本题要求的确定程度。',
        'correction_note': '明确would与结果的确定程度，避免把过去条件句误教成只能使用would这一种情态动词。',
    },
    'CX-GRAM-0107-01': {
        'accepted_additions': ['having locked'],
        'explain': '后文能回想转钥匙的动作，说明记得已经锁过门，用locking；having locked也可接受，额外突出锁门已完成。to lock表示记得去做尚待完成的事，不符合这里对已发生动作的回忆。',
        'correction_note': '补充接受having locked，保留对已做动作的回忆与待办提醒之间的意义区别。',
    },
    'CX-GRAM-0109-01': {
        'prompt_suffix': '（用过去分词作后置定语）',
        'explain': 'suggestions承受collect，题目指定用过去分词作后置定语，所以填collected；主句谓语为will be discussed。若调查尚未进行，to be collected可以表达待收集，但该形式不符合本题指定的过去分词任务。',
        'correction_note': '明确要求过去分词，避免在未限定调查时间的语境中把待收集的其他表达误判为语法错误。',
    },
    'CX-GRAM-0110-01': {
        'accepted_additions': ['Having realised', 'Having realized'],
        'explain': 'Realising或Realizing用主动分词交代停下查看地图的原因；Having realised或Having realized也自然，明确先意识到迷路，随后停下查看。逻辑主语都为we，区别是是否额外标出先完成；realise/realize均为有效拼写。',
        'correction_note': '补充接受完成式Having realised/Having realized，并解释其先发生的意义。',
    },
    'CX-GRAM-0111-01': {
        'accepted_additions': ['Having been encouraged'],
        'explain': 'Nora承受朋友的鼓励，Encouraged用过去分词交代参赛的原因；Having been encouraged也可接受，以被动完成式明确鼓励先于参赛。两者的逻辑主语都是Nora，不能因被动关系就排除完成式。',
        'correction_note': '补充接受Having been encouraged，区分被动关系与先发生的完成意义。',
    },
    'CX-GRAM-0204-01': {
        'prompt': 'We are discussing ___ to invite another speaker.（填一个表示“是否”的词）',
        'explain': '本题问是否邀请，用whether to invite；if不能直接引导to invite。how或when可引出怎样邀请、何时邀请等不同问题，但不表达本题指定的是否。',
        'correction_note': '补充是否这一语义目标，避免把how/when引出的其他合理问题误判为结构错误。',
    },
    'CX-GRAM-0204-02': {
        'prompt_suffix': '（填一个表示“是否”的词）',
        'explain': '本题表达计划取决于是否有足够志愿者，用whether；标准用法在介词on后不用if。when表达取决于何时有人手，也能构成从句，但改变了本题指定的是否这一问题。',
        'correction_note': '明确是否的语义目标，同时保留介词后用whether而非if的标准结构要求。',
    },
    'CX-GRAM-0205-02': {
        'accepted_additions': ['have reached'],
        'explain': 'as soon as引导的将来时间从句可用reach表示一到站就联系，也可用have reached强调到站已经完成；两者都与will send搭配。时间从句不用will reach并不意味着只能使用一般现在时。',
        'correction_note': '补充接受have reached，说明将来时间从句也能用现在完成时突出先完成。',
    },
    'CX-GRAM-0206-01': {
        'prompt': '___ the task was difficult, the team did not give up.（填一个表示“虽然”的词或连接短语）',
        'accepted_additions': ['While', 'Even though', 'Whilst'],
        'explain': 'Although、Though、While、Even though和Whilst都能引出这里的让步关系：任务困难，团队仍未放弃。While此处表示虽然，Even though使让步更有强调意味；Whilst是较正式的英式用法，表示although；本题允许词或连接短语。让步从句前置后，主句不再另加but。',
        'correction_note': '补充接受While、Even though与Whilst，并明确允许连接短语，保留让步含义的差别。',
    },
    'CX-GRAM-0301-02': {
        'prompt_suffix': '（填冠词）',
        'explain': '前句已引入a map，后句再次特指同一张地图，按题目要求填冠词The。This等指示限定词也能形成自然续句，但不属于本题要求的冠词。',
        'correction_note': '明确只填冠词，避免把This map这样的自然指示表达误说成语法错误。',
    },
    'CX-GRAM-0401-01': {
        'prompt_suffix': '（叙述过去发生的事，用一般过去时）',
        'explain': 'Not until时间状语前置，主句部分倒装；题目已指定过去叙述，因此用did+we+realise。the next morning本身不决定时态；若叙述未来，用will可形成另一种时间视角。',
        'correction_note': '明确过去叙述与一般过去时，不能仅凭the next morning排除未来时间视角。',
    },
    'CX-GRAM-0403-01': {
        'prompt_suffix': '（使用省略结构，填一个单词）',
        'explain': '完整条件从句是If I am invited，主从句主语一致，按题目要求省略I am，留下被动分词invited。完整填写I am invited也有语法依据，但不符合本题的省略和单词数量要求。',
        'correction_note': '明确使用省略结构并只填一个词，避免把完整条件从句当作语法错误。',
    },
}


def _apply_grammar_revisions():
    by_id = {q['id']: q for q in QUESTIONS}
    assert len(by_id) == len(QUESTIONS), 'Duplicate grammar question IDs'
    assert set(_GRAMMAR_REVISIONS).issubset(by_id), 'Unknown grammar revision ID'
    for qid, revision in _GRAMMAR_REVISIONS.items():
        q = by_id[qid]
        q['accepted'] = list(dict.fromkeys(q['accepted'] + revision.get('accepted_additions', [])))
        q['prompt'] = revision.get('prompt', q['prompt']) + revision.get('prompt_suffix', '')
        q.update(explain=revision['explain'], version='2', revised_at='2026-09-30',
                 correction_note=revision['correction_note'])


_apply_grammar_revisions()
