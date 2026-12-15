"""Original explain-first teaching guides. No exam/review claims.

The stable keys reference the existing knowledge library. Examples here are
worked demonstrations, never re-labelled as unseen independent assessments.
"""

def concept(title, body): return {'title': title, 'body': body}
def example(title, problem, steps, answer, transfer):
    return {'title': title, 'problem': problem, 'steps': [{'title': t, 'body': b} for t,b in steps], 'answer': answer, 'transfer': transfer}
def contrast(left, right, rule): return {'left': left, 'right': right, 'rule': rule}
def guide(hook, concepts, examples, contrasts, pitfalls, recap, anatomy=None):
    return {'hook':hook,'concepts':concepts,'examples':examples,'contrasts':contrasts,'pitfalls':pitfalls,'recap':recap,'anatomy':anatomy or [],'human_reviewed':False,'source':'原创分步教学示例；参考语法规则核对，未经独立教师审校。'}

GUIDES = {
'GRAM-0001': guide(
 '先不用背五个缩写。英语句子像一个小场景：谁，在做什么，动作还需要谁或什么？先抓住这个骨架，再处理长长的修饰语。',
 [concept('主语：这句话在说谁或什么','主语常是名词或代词，也可以是一整段内容。The students in our class 中，主语中心是 students，in our class 只是说明哪群学生。不要把介词后的 class 误当成主语。'),
  concept('谓语：句子真正陈述的动作或状态','The students have finished the project. 中 have finished 是一个完整谓语。助动词和主要动词一起看，不能把 have 与 finished 算成两个互不相干的谓语。'),
  concept('动词决定后面需要什么','arrive 可以独立交代动作；read 常接阅读对象；be/seem/become 后接说明主语的表语；give 可以接接收者和事物；make 在某些用法中接宾语及补充说明宾语的成分。'),
  concept('五种骨架是识别工具，不是所有表达的完整清单','S+V：Birds sing.；S+V+O：Birds eat seeds.；S+V+C：The room is quiet.；S+V+O+O：She gave me a map.；S+V+O+C：We found the map useful. 地点、时间等成分也可能是动词所必需的，分析时要看具体用法。')],
 [example('把修饰先放在一边','The young volunteers at the station gave the visitors a clear map.',[
  ('先找动作','gave 是 give 的过去式，先问“谁给？”得到 The young volunteers at the station。'),('认出两个对象','the visitors 是接收者；a clear map 是给出的事物。'),('还原骨架','Volunteers gave visitors a map. → 主语 + 谓语 + 间接宾语 + 直接宾语；at the station 修饰 volunteers。')],
  '这句话核心意思是：志愿者给游客一张地图。','遇到两个名词短语，不急着认成两个宾语；先问它们是否是“接收者 + 事物”。'),
  example('为什么 useful 不是第二个宾语？','We found the map useful.',[
   ('定位动作与对象','found 表示“发现/认为”，the map 是被评价的对象。'),('检验后项关系','useful 在说地图的性质；可以理解为 the map was useful。它不是另一个被找到的东西。'),('确定职能','useful 补充说明宾语 the map，因此是宾语补足语。')],
   'We / found / the map / useful：S + V + O + C。','再比较 We found a map in the drawer.，in the drawer 交代发现地图的位置，不是“地图具有的性质”。')],
 [contrast('She gave me a book.：me 与 a book 是不同对象','She made me happy.：happy 描述 me 的状态','问后项能否说明前面的对象；“给某人某物”与“使某人怎样”不能混看。')],
 ['不要以汉语词序替代动词的实际用法。','系动词后的形容词可以作表语；不是“动词后都跟宾语”。'],
 ['先找到完整谓语，再围绕谓语找主语和必要成分。','长句可以先缩成短骨架，再把修饰信息放回去。'],
 [{'text':'The young volunteers','role':'主语','note':'谁在做这件事'},{'text':'gave','role':'谓语','note':'动作与过去时间'},{'text':'the visitors','role':'间接宾语','note':'给谁'},{'text':'a clear map','role':'直接宾语','note':'给什么'}]),

'GRAM-0002': guide(
 '看到长句，先别从第一个词硬翻到底。先找真正的谓语，把“谁做什么”读通，剩下的部分再分层接上。',
 [concept('主干与修饰分层','主干负责交代主要事件；定语缩小名词范围，状语交代时间、原因、条件、方式等。删去修饰只是一种分析动作，不等于正式翻译时可以丢掉信息。'),
  concept('先数分句，再数谓语','有连接词时，一句话可以包含多个分句，各有自己的主语和谓语。The girl who won the race smiled. 中 won 属于 who 引导的从句，smiled 才是主句谓语。'),
  concept('别把所有动词形状都当谓语','to read、reading、written 都可能是非谓语。看到 -ing/-ed 不能只靠词尾下结论，要检查助动词和连接词。is reading 是谓语，the girl reading outside 中 reading outside 修饰 girl。')],
 [example('先抓外层，再读内层','The book that my teacher recommended last week has changed my view of science.',[
  ('圈出从句范围','that my teacher recommended last week 从 that 开始，补充说明 book；从句内 my teacher 是主语，recommended 是谓语。'),
  ('读出主句骨架','The book has changed my view. 注意 has changed 是现在完成时的完整谓语。'),
  ('补回信息','哪本书？老师上周推荐的。改变了什么？我对科学的看法。last week 属于推荐事件，不要求主句改成一般过去时。')],
  '老师上周推荐的那本书改变了我对科学的看法。','先按分句归属分配时间状语，不能看到 last week 就决定整句所有动词时态。'),
  example('介词短语再长也不抢主语位置','The quality of the answers from the two groups was different.',[
  ('找中心词','The quality 是主语中心，of the answers 和 from the two groups 提供限定。'),('核对谓语','系表结构 was different 描述质量；was 是系动词，与单数 quality 保持一致，different 是表语。'),('检验缩句','The quality was different. 骨架成立；不能因紧邻 groups 就用 were。')],
  '两组答案的质量不同。','主谓一致看主语中心与语法结构，而不是看离谓语最近的名词。')],
 [contrast('The students studying outside are quiet.：studying outside 是修饰','The students are studying outside.：are studying 是谓语','找有无助动词，以及句子是否已有承担时态的谓语。')],
 ['分析括号不能跨越从句边界乱配主谓。','介词短语里的名词通常不决定主句谓语的单复数。'],
 ['标出连接词与谓语，分清各自所属的分句。','翻译顺序可以调整，但逻辑和限定信息不能丢。']),

'GRAM-0004': guide(
 '时态不是看到 yesterday 就填过去式的找词游戏。先站稳叙述时间点，再看动作是经常发生、正在发生，还是已经完成并影响这个时间点。',
 [concept('第一层：叙述时间在哪里','现在、过去、未来是观察位置。Yesterday at eight 是一个过去参照点；By the time we arrived 中 arrived 也是过去参照点。'),
  concept('第二层：动作与参照点是什么关系','一般体陈述事件或习惯；进行体看某时正在展开的过程；完成体从某个时间点回看更早的动作/状态。不要把“动作结束了”直接等同于完成时。'),
  concept('最后核对：主语、语态、时间范围','先确定是否缺谓语，再判断主动被动，最后决定人称和单复数。时间词只是证据之一，不代替上下文。')],
 [example('同一动作，三个观察窗口','比较：I read the report yesterday. / I was reading it at eight yesterday evening. / I have read it, so I can discuss it now.',[
  ('定位三个参照点','第一句把事件放进已结束的昨天；第二句选取昨晚八点的过程；第三句从现在回看阅读经历。'),('解释选择','read（过去式）记录事件；was reading 描述当时正在读；have read 强调现在已有讨论所需的信息。'),('避免机械规则','第三句不是因为中文有“已经”才用完成时，而是语境将过去阅读和现在联系起来。')],
  '时间点 + 动作视角 + 当前语境，一起决定时态。','“昨天读过”与“现在知道内容”都可能涉及同一事件，但说话者表达重点不同。'),
  example('在过去的某点向前回看','When we reached the cinema, the film had already started.',[
  ('找到过去锚点','reached 是“我们到达”这个过去时点。'),('给动作排序','电影开始在我们到达之前，而不是现在之前。'),('选用形式','先发生的 start 用 had started；到达用 reached。')],
  '过去更早：had started → 过去参照：reached → 现在。','只说 The film started at seven yesterday. 时，用一般过去时就够了。')],
 [contrast('过去某个确定时段：She worked there in 2023.','截至现在仍有关联：She has worked there since 2023.','先判断时间范围是否延伸到参照点，不只背一个 since。')],
 ['时间状语可能只修饰一个从句。','叙述先后很清楚时不一定每个更早动作都必须用过去完成时。'],
 ['先找时间锚点，再看事件/过程/回看关系。','先判职能和语态，再把完整谓语形式写出来。']),

'GRAM-0007': guide(
 '现在完成时的重点在“现在”：过去发生的事为什么此刻还值得说？可能因为结果、经历，或状态一直延续到现在。',
 [concept('结构：have / has + 过去分词','I have finished；she has finished。finished 在这里是过去分词，不是单独的过去时谓语。否定在 have/has 后加 not，疑问把 have/has 放到主语前。'),
  concept('三种常见联系','结果：I have lost my key.（现在可能无法开门）；经历：I have visited the museum twice.（到目前的人生经历）；延续：I have lived here for five years.（通常表示现在仍住这里）。'),
  concept('已结束时间通常用一般过去时','若明确说 yesterday、last year、in 2020，事件被放入已结束的时间段，通常用一般过去时。this week 是否结束取决于语境；不能给时间词贴永久标签。'),
  concept('持续多久，要选能持续的表达','“到这儿三年了”通常说 I have been here for three years. arrive 是到达这一变化，不能直接用 have arrived for three years 表示持续居住。')],
 [example('从现在能不能进门理解','I cannot enter the classroom. I have left my key at home.',[
  ('先读现在处境','cannot enter 是现在的问题，不只是讲过去故事。'),('找过去事件的当前结果','把钥匙落在家里，使现在没有钥匙。'),('组成谓语','主语 I 配 have，leave 的过去分词是 left，所以 have left。')],
  'I have left my key at home. 与现在打不开门直接相关。','如果追问 When did you leave it there?，是在问具体过去时间，改用一般过去时。'),
  example('延续状态与已经结束的经历','Mina has lived in this town since 2021. / Mina lived in this town from 2021 to 2024.',[
  ('画出时间范围','since 2021 从过去延伸到现在；from 2021 to 2024 给出了已结束的区间。'),('对应意义','前句通常说她现在仍在这里；后句只陈述那段居住经历。'),('核对形式','Mina 单数，完成时用 has lived；一般过去时用 lived。')],
  '“住了多久”并不自动决定完成时；是否连到现在才是关键。','for three years 也能和一般过去时搭配，表示已经结束的三年。')],
 [contrast('I have read this book.：说现在已有阅读经历','I read this book last winter.：说过去确定时段发生的事','完成时和一般过去时不是“是否读完”的区别。')],
 ['不要写 I have seen him yesterday.','gone to 通常表示去了尚未返回；been to 常表示去过并已返回，仍要结合语境。'],
 ['现在完成时从现在回看过去。','时间范围、状态延续与当前结果，比机械关键词更重要。']),

'GRAM-0101': guide(
 '非谓语不是一见空格就做 doing / done / to do 三选一。先弄清这里需不需要一个承担时态的谓语，再问这个动作在句子中担任什么工作。',
 [concept('第一关：谓语位置够不够','The students ___ in the lab. 单独成句时需要谓语；The students working in the lab are careful. 已有 are，working in the lab 修饰 students。并列或从句可以另有谓语，要先找连接关系。'),
  concept('第二关：职能与搭配','作主语或宾语时要看动词/介词搭配；作定语或状语时要看逻辑主语、主动被动和时间关系。不是所有主动都一律 doing，不是所有将来都一律 to do。'),
  concept('第三关：动作归谁','Walking into the room, I noticed a picture. walking 的执行者是 I；Written in simple English, the story is easy to read. story 与 write 是被动关系。'),
  concept('完成形式表示相对更早','Having finished the task, she went home. finishing 发生在 went home 之前。非谓语没有独立的现在/过去时，时间要相对于主句理解。')],
 [example('同一个 clean，先判断位置','The volunteers cleaning the beach are from our school.',[
  ('找主句谓语','are 是谓语，主语中心是 volunteers。'),('确定空位职能','cleaning the beach 说明哪些志愿者，作后置定语。'),('判断关系','志愿者主动清理海滩，语境描写正在进行的活动，用 cleaning。')],
  '清理海滩的志愿者来自我们学校。','换成 The beach cleaned by volunteers looks beautiful. 时，beach 是被清理的对象，要用 cleaned。'),
  example('目的不是普通的伴随','Lena opened the window to let fresh air in.',[
  ('圈出已有谓语','opened 已承担主句动作和过去时间。'),('询问后半句功能','为什么打开窗户？为了让新鲜空气进来。'),('选择目的表达','这里用 to let 表目的；let 后 fresh air 作宾语，in 表进入。')],
  'to let fresh air in 是目的状语。','不能把“主语主动做”直接变成 letting；先问它表示目的还是伴随情况。')],
 [contrast('She stopped talking.：停止说话','She stopped to talk.：停下原来的事，为了说话','句子职能与动词搭配可以改变意思，不能只比较形式。')],
 ['分词状语的逻辑主语要与主句主语合理对应，避免悬垂。','过去分词常表被动/完成，但需看具体动词与用法，不用口诀替代句意。'],
 ['先判谓语/非谓语，再判职能、搭配、逻辑关系。','用主句做时间参照，别把 doing 当现在、done 当过去。']),

'GRAM-0107': guide(
 '有些动词后面既能接 -ing，也能接 to do，但句意会变。最有效的办法是把“前后两个动作的顺序和目的”说清楚。',
 [concept('remember / forget：动作是否已经发生','remember doing 回忆做过的事；remember to do 记得去做在“记起”那个时点尚待执行的事；I remembered to lock the door 表示先记起，随后锁了门，不等于动作现在还没做。forget doing 表示忘了有过这段经历；forget to do 常表示忘记做，结果没做。'),
  concept('stop：停止哪件事','stop doing 停止正在/一直做的动作；stop to do 停下别的活动，转而做后面的事。to do 在这里说明停下来的目的。'),
  concept('try：试一种办法，还是努力完成','try doing 试试某办法，看效果如何；try to do 努力/设法做某事，并不单独保证成功或失败。'),
  concept('固定搭配仍然要积累','enjoy doing、decide to do 等不能任意互换。把词放进完整句意中学，不把本课几个可对比动词推广到所有动词。')],
 [example('对话里的时间关系','“Remember to lock the door.” “I remember locking it before I left.”',[
  ('读第一句说话目的','第一句在提醒一个需要完成的动作，所以 to lock。'),('读第二句时间顺序','第二句在回忆离开前做过的锁门动作，所以 locking。'),('解释差异','前者着眼于待办，后者着眼于记忆中的经历，不能由 remember 一个词机械选形式。')],
  '记得要锁门 / 记得已经锁过门。','I forgot to bring my notebook. 表示该带却没带，不是“忘记了带过的经历”。'),
  example('电脑卡住时的两种 try','I tried to restart the computer, but the button did not work. / Try restarting it; that may help.',[
  ('看第一句困难','努力执行重新启动，但是按钮不起作用，用 tried to restart。'),('看第二句建议','把重启当作一种可能有效的解决办法，建议 try restarting。'),('不夸大区别','两种表达在部分情境中可以接近，但语境焦点分别是努力完成和试一种方法。')],
  'try to do 强调设法做；try doing 强调尝试办法。','不要写“try to do 一定失败”；成功与否要由上下文说明。')],
 [contrast('They stopped running.：不再跑了','They stopped to drink some water.：停下原先活动去喝水','先说清“停止的动作”与“停下来要做的动作”。')],
 ['不要把 remember doing 误解为正在记忆这个动作。','mean doing 是意味着；mean to do 是打算。具体意思要放回语境。'],
 ['先讲出句意，再判断两个动作的关系。','用完整对比例句记搭配，比只背词表更可靠。']),

'GRAM-0201': guide(
 '定语从句就是在名词后面加一段说明。关系词既连接这段说明，又在说明内部承担主语、宾语或所属关系等职能。',
 [concept('先行词：这段说明在说谁','The student who helped me is my classmate. 从句 who helped me 修饰 student；不是修饰离它最近的任意词。'),
  concept('关系词要补从句缺口','The student ___ helped me 中缺主语，指人用 who/that；the book ___ I bought 中 bought 缺宾语，指物可用 which/that。限定性从句中作宾语的关系代词在合适条件下可省略，作主语不能省略。'),
  concept('whose 表所属，不只用于人','the writer whose book won a prize 中，whose book 一起充当从句主语，whose 表示“这位作家的”。whose 也可用于事物的所属关系。'),
  concept('逗号会改变信息功能','非限定性从句补充额外信息，不能用 that，也不能直接省略关系词。不能把“有逗号”当排版习惯忽略。')],
 [example('先补成普通句，再选关系词','The photos ___ we took at the lake are on the wall.',[
  ('找到先行词','photos 是被说明的事物。主句为 The photos are on the wall。'),('补回从句','we took the photos at the lake：we 是主语，took 后缺宾语。'),('决定形式与边界','限定性从句中可用 which 或 that，也可省略；不能再在 took 后重复加 them。')],
  'The photos (which/that) we took at the lake are on the wall.','关系词已经承担宾语，不写 the photos which we took them。'),
  example('为什么这里不能省略？','The student who designed the poster won a prize.',[
  ('拆出从句','The student designed the poster. → 主语是 the student。'),('用关系词替代','who 替代主语，连接名词与从句。'),('检查省略后果','去掉 who 后，student designed...won... 出现两个没有连接关系的谓语，结构被破坏。')],
  'who 在从句中作主语，不能省略。','宾语关系词是否能省略还要检查从句类型及介词位置，不能只记“宾语都省”。')],
 [contrast('The guide who speaks French is waiting.：限定哪位导游','Our guide, who speaks French, is waiting.：补充已知导游的信息','限定性与非限定性看信息功能；后者不用 that，关系词也不省略。')],
 ['先行词是地点，不等于一定选 where；还要看从句是否缺主语/宾语。','不要在关系词和从句里重复放回同一个宾语。'],
 ['先行词类别 + 从句缺口 + 从句类型，三步决定关系词。','关系词不是装饰，它通常承担从句内部职能。']),

'GRAM-0202': guide(
 'place 后可以用 which，也可以用 where。关键不是 place 表示地点，而是后面的句子缺“一个东西”还是缺“在什么地方”。',
 [concept('where / when / why 通常提供状语关系','the place where we met：we met 在这里说明相遇，where 补充地点；the day when we met 补充时间；the reason why she left 补充原因。'),
  concept('关系代词可作宾语，关系副词不能顶替','the place which we visited 中 visit 需要访问对象，which 是宾语；不能写 the place where we visited 来表达“我们参观的地方”。'),
  concept('介词 + which 的介词由关系决定','the room in which we studied = the room where we studied；the day on which we met = the day when we met。不要无论什么名词都用 in which。'),
  concept('介词放在关系词前时的边界','正式表达中常用介词 + which（物）/ whom（人），不用介词 + that；关系词不能在这一位置省略。')],
 [example('用完整句检查 visited 和 stayed','This is the village ___ we visited. / This is the village ___ we stayed.',[
  ('补第一句','We visited the village.：visit 后缺宾语，用 which/that，限定性从句中也可省略。'),('补第二句','We stayed in the village.：需要“在村里”的地点关系，用 where 或 in which。'),('回到完整句意','两句的 village 相同，决定差别的是从句中 visited/stayed 的用法。')],
  'visited → (which/that)；stayed → where / in which。','把先行词放回从句，是检查“关系代词还是关系副词”的实用方法。'),
  example('为什么 reason 也能用 which？','The reason ___ he gave was unconvincing.',[
  ('找主句','The reason was unconvincing。'),('检查从句缺口','He gave the reason.：gave 缺宾语，不是缺原因状语。'),('选关系词','限定性从句中用 which/that 或省略，不用 why。')],
  'The reason (which/that) he gave was unconvincing.','对比 the reason why he left：he left 后的从句需要的是离开的原因。')],
 [contrast('the day which I will never forget：forget 的宾语','the day when we first met：相遇的时间','先行词的意思相同，从句里的职能不同。')],
 ['不能只看 place / day / reason 就选 where / when / why。','介词必须符合动词搭配或语义关系。'],
 ['先把先行词放回从句，看需不需要介词。','缺名词性成分想代词，缺时地因状语再考虑副词。']),

'READ-0001': guide(
 '细节题不是在文章里找到同一个单词就结束。真正要核对的是：谁、做了什么、在什么条件下，以及选项有没有偷偷换掉这些限定。',
 [concept('先把问题缩成任务','问原因就找因果，问做法就找动作，问时间就找事件发生点。先看题干的对象和限定，再去定位。'),
  concept('定位词只是路标','人名、数字、专有名词通常有助定位；定位到一句后要读必要的前后句。答案常用同义表达，不一定复制原词。'),
  concept('逐项核对四个位置','对象是否一致；动作是否同义；范围是否扩大；条件、时间和否定是否保留。some 不能变成 all，can 不能变成 must。')],
 [example('同义改写不等于扩大范围','原创短文：The museum offers free entry to students who live in the local area on Friday afternoons. Other visitors pay the usual fee.\n问题：Who can enter without paying on Friday afternoons?',[
  ('划出限制','students who live in the local area 是对象；Friday afternoons 是时间；free entry 是免入场费。'),('写出可接受改写','Students living locally. 仍保留居住在当地的学生这个范围。'),('排除似是而非','All students 扩大对象；local residents 把学生扩大成居民；all visitors 与 Other visitors pay 相冲突。')],
  '符合证据的答案是“居住在当地的学生”。','每次用一句“原文允许我说到哪里”为答案划边界。'),
  example('题干问原因，不要只抓邻近动作','原创短文：Nora moved the meeting online because heavy rain had closed the road. She sent the link at nine.\n问题：Why was the meeting moved online?',[
  ('识别问题类型','Why 要求迁到线上的原因。'),('找明确因果','because 后说明大雨导致道路关闭，这是改变方式的原因。'),('分开后续措施','九点发送链接是安排变化后的做法，不是会议改线上的原因。')],
  '因为大雨造成道路关闭。','相邻句可能分别写原因、决定、措施，不能按“最近的句子”作答。')],
 [contrast('文中有相同关键词：只完成定位','主语、动作、条件和范围全部一致：才支持答案','找到词并不等于找到正确选项。')],
 ['不要用常识替代文章证据。','看到选项与原文完全同词也要检查否定和主客体。'],
 ['问题类型 → 定位 → 读上下文 → 核对改写边界。','把错误选项错在哪里具体说出来。']),

'READ-0004': guide(
 '长难句常常只是短句被加了几层说明。目标不是给每个词贴完标签，而是还原主干、看清逻辑，让整句意思不走样。',
 [concept('第一遍只抓主句','优先找主句主语和谓语，把从句、插入语、较长的介词短语暂时括起来。暂时跳过不是永远忽略。'),
  concept('第二遍辨认连接逻辑','although 表让步，because 表原因，if 表条件；that/which/who 等可能引导从句。确定从句在修饰谁或承担什么成分。'),
  concept('第三遍补回信息','把时间、范围、态度、程度等限制按关系接回。特别保留 not、only、some、may 这样的边界词。')],
 [example('主句藏在让步和定语之间','Although the project, which began with only six volunteers, faced several delays, it eventually provided books for three village schools.',[
  ('先切大结构','Although ... faced several delays 是让步部分；it eventually provided books ... 是主句。'),('处理插入从句','which began with only six volunteers 补充说明 project，不能把 began 当整句主谓语。'),('读主干并回填','The project faced delays, but it provided books. 回填：起初只有六位志愿者；最终为三所乡村学校提供书籍。')],
  '尽管这个起初只有六位志愿者的项目经历数次延误，最终仍为三所乡村学校提供了书籍。','转折/让步决定作者强调什么，但细节题仍需保留完整事实。'),
  example('that 后一整句充当观点内容','Researchers believe that the time children spend outdoors matters more than the number of organised activities they join.',[
  ('外层结构','Researchers believe + 一项观点；that 引导宾语从句。'),('内层主干','the time ... matters more than the number ...；比较的是户外时间与有组织活动的数量。'),('还原省略关系词的修饰','children spend outdoors 修饰 time；they join 修饰 activities。不能把两个修饰句当作者的主结论。')],
  '研究者认为，儿童在户外度过的时间比他们参加的有组织活动的数量更重要。','翻译时先说清比较的两端，别把“数量更重要”翻反。')],
 [contrast('句法主干：帮助找到主要陈述','逻辑词与限定语：决定陈述的真实边界','缩句是中间步骤，最终理解要把信息接回来。')],
 ['不要逢逗号就切成互不相关的句子。','长句译完再检查谁修饰谁、比较两端是否一致。'],
 ['圈谓语和连接词，分层读。','用一句短话概括主干，再补重要限制。']),

'WRITE-0001': guide(
 '应用文先解决读者的问题：我为什么写、你需要知道什么、接下来希望你怎么做。结构清楚比堆高级词更重要。',
 [concept('审题先做四项清单','写给谁、自己是什么身份、写作目的、必须包含哪些信息。没有给出的具体事实不擅自编造成确定安排；原创练习的设定可以按题目自拟。'),
  concept('三段各有工作','第一段说明目的与必要背景；第二段逐一展开题目要点；第三段提出合理期待或礼貌收尾。不是强制每篇恰好三段，而是避免功能混杂。'),
  concept('展开要点用“信息 + 用处/理由”','只写 There will be an activity. 信息不足；补活动内容、时间地点及读者参与方式。不要为了凑词数重复同一观点。'),
  concept('先写能控制的句子，再做一次升级','先保证主谓完整、时态一致、指代明确。只在确实表达条件、原因或修饰关系时加从句，不强插倒装和复杂句。')],
 [example('从要点到一封清楚的邀请','原创任务：给交换生 Alex 写邮件，邀请他周六上午10点在学校花园参加种植活动，说明活动内容并请他最迟周五回复。',[
  ('列清单','目的：邀请；时间地点：Saturday at 10 a.m., school garden；内容：plant flowers, learn to care for them；回复期限：最迟周五（by Friday）。'),
  ('安排三段','开头邀请；主体给出时间地点和两项活动；结尾请对方最迟周五回复。'),
  ('写成自然句','I am writing to invite you to our planting activity. / We will meet in the school garden at 10 a.m. on Saturday. / Please let me know by Friday if you can join us.')],
  'Dear Alex,\nI am writing to invite you to our planting activity this Saturday.\nWe will meet in the school garden at 10 a.m. We will plant flowers and learn how to care for them.\nPlease let me know by Friday if you can join us. I hope to see you there.\nBest wishes,\nLi Hua',
  '这是结构示范，实际考试须按题目要求控制词数、身份、要点与格式；不要把范文中的设定硬套到别题。'),
  example('修一句空泛的主体句','初稿：The activity is very good and meaningful.',[
  ('找信息缺口','good 和 meaningful 都没有告诉读者会做什么。'),('补具体活动','You will plant flowers with other students. 先给出可想象的行动。'),('再加相关用处','... and learn how to look after them. 用结果说明价值，无需重复 very meaningful。')],
  'You will plant flowers with other students and learn how to look after them.','升级应增加准确的信息或清晰的关系，不只是换长单词。')],
 [contrast('模板句很多，但读者不知道时间地点','普通词句清楚，要点完整且安排可执行','优先检查沟通是否完成，再检查语言变化。')],
 ['不要漏掉回复期限、身份或题目指定的某个要点。','不把示范短文的长度说成所有考试应用文的统一标准。'],
 ['审题清单 → 功能分段 → 具体展开 → 语言与要点复查。','范文用于拆解结构，不作为必须背下来的唯一答案。']),

'FILL-0001': guide(
 '语法填空先确定“这个位置需要什么”，再决定单词长什么样。只看空格前一个词，常常会把整个句子的结构看丢。',
 [concept('先读句意并找主干','通读所在句和必要上下文；圈主语、谓语与连接词。判断空格位于哪个分句，避免让邻近词干扰。'),
  concept('有提示词：先分类，再变形','动词先判谓语/非谓语；谓语再判时间、语态、主谓一致。名词看单复数与所有格；形容词副词看职能与比较；派生词看空位应承担的词性。'),
  concept('无提示词：找结构缺口','名词前可能缺冠词/限定词；名词性结构前可能缺介词；两个分句间可能缺连接词。先用结构和句意缩小范围，别穷举小词。'),
  concept('写完再读回去','核对拼写、大小写、单复数、动词完整形式和上下文。某空局部看似通顺，不代表全句关系正确。')],
 [example('一步一步判断动词空','Last Friday, the books ___ (donate) to a village school by our class.',[
  ('判定需要谓语','句中 books 后缺陈述动作的谓语，没有其他谓语可承担这一工作。'),('时间与主被动','Last Friday 是过去时段；books 是被捐出的对象，因此一般过去时被动。'),('核对单复数和拼写','books 是复数，be 用 were；donate 的过去分词为 donated。')],
  'were donated','答案是完整谓语，不能只填 donated 后忽略被动助动词。'),
  example('不是见到形容词就机械加 -ly','The guide explained the rules ___ (clear), so everyone knew what to do.',[
  ('找修饰对象','空格说明 explained 这个动作怎样进行，修饰动词。'),('确定词性','这里需要副词，不是在 be 后作表语。'),('完成词形并回读','clear → clearly；so 后给出大家理解规则的结果，句意协调。')],
  'clearly','对比 The rules were clear.：clear 在系动词后作表语，不改成副词。')],
 [contrast('The result was surprising.：形容词作表语','The result changed surprisingly quickly.：副词修饰副词','判断词性要明确它在修饰谁或充当什么成分。')],
 ['一个分句里多了动词形式，要检查连接词与非谓语关系。','固定搭配只能在结构和语义都符合时使用。'],
 ['句意主干 → 空位职能 → 语法形式 → 全句复核。','错题应记录判错的那一步，不只抄最终答案。'])
}

SOURCES = [
 {'title':'British Council · Present perfect','url':'https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/present-perfect','scope':'现在完成时与现在的联系、已结束的过去时间；例句另行原创。'},
 {'title':'British Council · Non-defining relative clauses','url':'https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/relative-clauses-non-defining-relative-clauses','scope':'非限定性从句的关系词和省略边界；例句另行原创。'},
 {'title':'Cambridge English Grammar Today · Verb patterns','url':'https://dictionary.cambridge.org/grammar/british-grammar/verb-patterns-verb','scope':'动词搭配与形式影响意义；例句另行原创。'}
]
