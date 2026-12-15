from .common import opened,material
MATERIALS=[];QUESTIONS=[]
def task(kid,prompt,answer,why,rubric,mid=None):
    q=opened('CX-'+kid+'-01',kid,prompt,answer,why,rubric,mid);QUESTIONS.append(q);return q
def full(mid,title,kids,prompt,model,scaffold,rubric,kind='writing',**extra):
    q=opened(mid+'-Q01',kids[0],prompt,model,'先核对内容任务，再看段落衔接和语言。范文仅是一种实现方式；表达不同不等于错误，不按关键词自动给分。',rubric,mid)
    MATERIALS.append(material(mid,title,kind,prompt,kids,[q],model=model,scaffold=scaffold,rubric=rubric,estimated_minutes=25 if kind=='writing' else 40,**extra))
full('CW-01','邀请信：英语分享活动',['WRITE-0001','WRITE-0002','WRITE-0003','WRITE-0004','WRITE-0005','WRITE-0008'],
'''假设你是李华，邀请交换生 Alex 参加学校英语分享活动。写约80词的邮件，须写清：1. 周五15:30、学校图书馆；2. 分享一本喜欢的书，每人约三分钟；3. 说明活动意义并请周三前回复。这里的时间与人物均为原创练习设定。称呼与落款已给：Dear Alex, / Yours, / Li Hua。''',
'''Dear Alex,
I'm writing to invite you to our English sharing session in the school library at 3:30 p.m. this Friday. Each participant will introduce a favourite book in about three minutes and answer a few questions. Your reading experience would add a fresh perspective, and the session is a chance to exchange ideas rather than give a perfect speech. Please let me know by Wednesday whether you can join us. I hope to see you there.
Yours,
Li Hua''',
['先把三个内容点写成短句：We will meet... / Each person will... / Please reply...。','将邀请目的与时间地点放第一段；活动方式与意义第二段；回复要求第三段。','词块：invite you to；introduce a favourite book；exchange ideas；let me know by...。不强行使用倒装或生僻词。'],
['对象、邀请目的明确','时间地点与题干一致','介绍三分钟分享方式及意义','给出周三回复要求','句子完整，语气友好'])
full('CW-02','建议信：把口语练习拆小',['WRITE-0007','WRITE-0014','WRITE-0026'],
'''Alex 来信说自己能看懂英语范文，却很难独立开口。请写约80词回复：表示理解；给两条可执行建议并说明理由；表达鼓励。不要承诺某方法保证提高多少分。''',
'''Dear Alex,
I understand how frustrating it is to know an idea but struggle to express it. You could begin with three useful sentences about a familiar topic and change one detail each time. This makes the first attempt less demanding. I also suggest recording a short response and listening for one point to improve, instead of correcting everything at once. A small, regular practice session is easier to maintain. Your message does not have to be perfect to be worth sharing.
Best wishes,
Li Hua''',
['开头承认困难，不写空泛Don’t worry everything will be perfect。','建议1：三句起步＋替换细节；建议2：录短音＋只改一点；每条都加解释。','词块：You could...；I suggest doing...；instead of doing...。'],
['回应读懂但难输出的具体问题','至少两条能执行的建议','建议配理由','没有保证效果或责备口吻'])
full('CW-03','申请信：校园导览志愿者',['WRITE-0009'],
'''学校招募面向交换生的校园导览志愿者。请写约80词申请邮件：申请岗位；用一项具体经历说明适合；说明周三下午可参加培训。不得捏造获奖证书或推荐人。练习中可设定自己曾为新同学介绍图书馆借阅流程。''',
'''Dear Sir or Madam,
I would like to apply to be a volunteer campus guide. I enjoy helping newcomers feel welcome and can explain everyday school arrangements in English. Last term, I showed several new classmates how to borrow books from the library, which taught me to give clear instructions and check whether people needed further help. I am available for training on Wednesday afternoon. Thank you for considering my application. I would welcome the opportunity to contribute to the programme.
Yours faithfully,
Li Hua''',
['能力不要只写I am excellent，用“做过什么→学会什么→怎样服务岗位”的证据链。','先申请，再能力与经历，最后可用时间和感谢。'],
['岗位明确','经历具体且与岗位相关','培训时间符合题干','语气礼貌，无无根据夸大'])
full('CW-04','感谢信：演讲修改帮助',['WRITE-0010'],
'''老师 Ms Green 帮你缩短演讲开头并补充真实例子，让观点更清楚。写约80词感谢邮件：说清帮助；说明你学到了什么；表达将继续改进。不要只堆 grateful、helpful 等形容词。''',
'''Dear Ms Green,
Thank you for helping me improve my speech. Your suggestion to shorten the introduction gave me more space for a clear example. I also learned that an interesting story needs to support the main point, not simply attract attention. During the presentation, I felt more confident because I understood the purpose of each paragraph. I will use the same approach when preparing my next piece of writing. I truly appreciate the time and care you put into your feedback.
Yours,
Li Hua''',
['帮助内容：shorten introduction/add example；影响：clearer structure；后续：apply same approach。','感谢具体行为比“你改变了我的一生”等不合语境拔高更可信。'],
['点名具体帮助','解释学习收获','礼貌且不过度夸张'])
full('CW-05','变更通知：活动转室内',['WRITE-0011','WRITE-0021'],
'''为学生会写约80词英文通知。原定周六上午10点在操场举行的英语故事会，因天气预报有大雨改到学校礼堂；时间不变；请提前10分钟到场，自带笔记本。署名 Student Union。''',
'''Notice
The English storytelling session this Saturday will be held in the school hall instead of on the playground because heavy rain is forecast. The starting time remains 10 a.m. Please arrive ten minutes early so that everyone can be seated before the first story begins. Bring a notebook if you would like to record useful expressions. The programme and speaking order will stay the same. Thank you for checking the new venue and helping the event run smoothly.
Student Union''',
['三步：原安排→更改内容与原因→参与者行动。','用will be held突出活动安排；时间不变要明确写remains。'],
['地点变更准确','原因与不变时间均明确','提前10分钟和自带笔记本落实','通知格式，不写私人信称呼'])
# Replace optional notebook wording with required wording: prompt says bring it.
MATERIALS[-1]['model']=MATERIALS[-1]['model'].replace('Bring a notebook if you would like to record useful expressions.','Please bring a notebook to record useful expressions during the session.')
MATERIALS[-1]['questions'][0]['answer']=MATERIALS[-1]['model']
full('CW-06','道歉信：归还图书延迟',['WRITE-0035'],
'''你借了 Alex 的书，本应周一还，但整理书桌时漏放进书包。写约80词邮件：承认迟还并道歉；简要解释而不推责；提出周二午休送到图书馆门口，并确认对方是否方便。''',
'''Dear Alex,
I'm sorry I did not return your book on Monday as promised. I reorganised my desk over the weekend and forgot to put it in my schoolbag. I should have checked before leaving home, and I understand that you may need it. I can bring it to the library entrance during Tuesday's lunch break. Please let me know whether that suits you, or suggest another convenient arrangement. Thank you for your patience, and I apologise for the inconvenience.
Yours,
Li Hua''',
['道歉→短解释并承担责任→具体补救→询问安排。','I should have checked表达本应做却没做，服务真实语境，不为复杂而复杂。'],
['明确迟还事实与道歉','解释不推责','补救时间地点具体','征求对方方便'])
full('CW-07','演讲稿：从小问题开始',['WRITE-0036','WRITE-0024'],
'''为班级英语分享会写约100词发言，主题 Small Questions Matter。包括一个课堂提问的具体例子及对同学的建议。注意是口头发言，不是私人信。''',
'''Good morning, everyone.
Have you ever kept quiet because a question seemed too simple? Last week, I almost did. I could read the labels on a science diagram, but I did not understand how two parts were connected. When I finally asked, several classmates nodded. The teacher's explanation helped all of us.
That experience reminded me that a small question can reveal an important gap. We do not need to wait until we have an impressive comment. When something is unclear, describe the exact point that confuses you. Asking carefully is not a sign that learning has failed; it is part of learning.
Thank you.''',
['问题引入→一个细节充分的小故事→针对性建议→简洁结束。','避免连续三句超长书面句，让听众听一次也能理解。'],
['紧扣小问题的价值','具体例子支撑主张','建议可执行','有发言开场结尾'])
full('CW-08','活动介绍：图书交换角',['WRITE-0037','WRITE-0025'],
'''为校英文报写约100词短文介绍新设图书交换角：图书馆入口处；每周五开放；带一本状况良好的书并附推荐便条；说明它如何促成交流。拟一个英文标题。''',
'''A Shelf of Shared Stories
A new book-exchange corner has opened near the library entrance and welcomes readers every Friday. Students can bring a book in good condition and leave a short note explaining why they recommend it. They may then choose another book to explore.
The corner is more than a way to find something new to read. A personal note can start a conversation between students who have never spoken before. It also gives familiar books another reader rather than leaving them untouched at home. Come with a story you value, and you may leave with a new idea as well as a different book.''',
['先交代what/where/when/how，再展开一个真实可解释的意义。','标题短而具体，不用The Best Activity Ever之类无法支撑评价。'],
['标题与活动一致','四项操作信息完整','意义有具体机制而非套话'])
full('CW-09','图表作文：数据与结论的边界',['WRITE-0038','WRITE-0027'],
'''以下为本题虚构调查数据：100名高一学生最常使用的学习地点（每人只能选一项）：教室45人、家中30人、图书馆20人、其他5人。写约100词英文短文：描述两项主要结果；提出一种可能解释并标明只是推测；说明不能代表全校所有年级。不要声称调查证明因果。''',
'''A survey of 100 first-year students asked where they studied most often. The classroom was the most common choice, selected by 45 students, while 30 chose home. The library accounted for 20 responses, and the remaining five fell into other locations.
One possible explanation for the classroom's popularity is that it is convenient during the school day. However, the survey did not ask respondents to explain their choices, so this remains a suggestion rather than a demonstrated cause. The results also describe only the students surveyed. Including other year groups would provide a broader picture before any school-wide decision is made.''',
['100人使人数恰等百分比，但先明确样本再写45%。','用may/one possible explanation区别观察与推断；不要用prove学习效果。'],
['数字准确且总数一致','描述而不罗列全部即可','解释明确标记推测','说明年级与样本边界'])
# Micro-writing: specific transformations and references for every writing skill.
D=[
('0001','把下面内容排成三段并写出英文：邀请Alex；周五15:30图书馆；分享喜爱的书；希望周三前回复。','I would like to invite you to our book-sharing session.\nIt will take place in the library at 3:30 p.m. on Friday. Each person will introduce a favourite book.\nPlease let me know by Wednesday whether you can join us.','第一段目的，第二段事项，第三段下一步；不是任何应用文都必须僵化三段。'),
('0002','写一至两句邀请信开头：邀请Alex来周五的英语分享会。不要先写一大段天气或自我介绍。',"I'm writing to invite you to our English sharing session this Friday.",'开头直接完成邀请功能，明确活动与时间；同义礼貌表达都可。'),
('0003','扩写活动主体：时间周五15:30，地点图书馆；每人三分钟推荐一本书。写两句而非信息清单。','The session will begin at 3:30 p.m. on Friday in the school library. Each participant will have about three minutes to introduce a favourite book.','时间地点写清，第二句用Each participant展开参与方式。'),
('0004','为邀请信写结尾：请周三前告知能否参加，并表达期待见面。','Please let me know by Wednesday whether you can join us. I hope to see you there.','回复截止和是否参加要全；I hope to see you there自然，不必强行用华丽句。'),
('0005','把这段改成邮件格式并修正大小写：dear alex i am writing to invite you to our club meeting. yours li hua','Dear Alex,\nI am writing to invite you to our club meeting.\nYours,\nLi Hua','称呼逗号，正文首字母大写，落款独立；格式具体以题干给定为准。'),
('0006','修正语言及信息错误。题干：周五15:30图书馆。原句：The activity will held at 3:30 in Friday on the playground.','The activity will be held at 3:30 p.m. on Friday in the library.','will be held补被动；on Friday；地点按题干而非只改语法；说明p.m.。'),
('0007','给“读得懂却说不出”的同学写两句建议，每句包含做法或理由。','You could practise describing one familiar object in three sentences. Keeping the task small may make it easier to begin.','建议小且可执行；may避免保证效果。'),
('0008','写一句邀请和一句活动说明：周六读书会，每人带一本喜欢的书。',"I'd like to invite you to Saturday's reading club. Please bring a book you would enjoy introducing to the group.",'invite sb to活动；不要写invite sb join无to。'),
('0009','申请导览志愿者：用“帮助新同学借书”的经历说明适合，而不是只说I am excellent。','Last term, I helped new classmates use the library, which taught me to give clear directions and check whether they needed further help.','经历→相关能力；具体比无证据形容词更有力。'),
('0010','写两句感谢：老师指出文章结构问题；因此你学会让例子支持观点。','Thank you for pointing out the problem in my essay structure. Your feedback helped me connect each example to the main idea.','thank sb for doing；效果要具体。'),
('0011','写变更通知的两句核心内容：因雨改到礼堂，周六10点不变。','Because heavy rain is forecast, the event will take place in the school hall instead of outdoors. It will still begin at 10 a.m. on Saturday.','更改地点和不变时间分别说明。'),
('0012','不要改变意思，用定语从句合并：The guide includes a map. The map shows places to rest.','The guide includes a map that shows places to rest.','that为从句主语；升级应服务信息组织，不是硬塞三种复杂结构。'),
('0013','把“她给我一张地图”用双宾语句式和介词改写各写一次。','She gave me a map.\nShe gave a map to me.','give sb sth / give sth to sb 两种框架，语义一致。'),
('0014','把命令“Practise speaking every day!”改为友好建议，并给一个小理由。','You could practise speaking for a few minutes each day, so that starting feels manageable.','could建议语气；可用I suggest practising，不能suggest you to practise。'),
('0015','合并：I borrowed a book. The book explained the history of the bridge.','I borrowed a book that explained the history of the bridge.','that/which指book并作explained主语；不要重复it。'),
('0016','用although合并且不保留but：The task was difficult. We completed it together.','Although the task was difficult, we completed it together.','although从句与主句相连，不再加but；困难与完成构成让步。'),
('0017','用what主语从句表达“让我最惊讶的是她的耐心”。','What surprised me most was her patience.','What在从句内作主语，整个从句作主句主语；不能用That surprised...来替。'),
('0018','在保持主语一致的前提下用分词合并：Mina checked the address. Then she sent the parcel.','Having checked the address, Mina sent the parcel.','先查后寄，用Having checked；分词逻辑主语Mina与主句主语一致。'),
('0019','将“Only then”放句首：I understood the importance of checking the source only then.','Only then did I understand the importance of checking the source.','only+状语前置，did I understand，understand恢复原形。'),
('0020','用强调句强调“the volunteers”：The volunteers made the event possible.','It was the volunteers who made the event possible.','强调人可who/that，删It was...who剩余主句完整。'),
('0021','改为以活动为主语的被动句：The school will hold the workshop in the hall.','The workshop will be held in the hall by the school.','will be held；by the school可省以突出安排，不用刻意塞每一处施事。'),
('0022','在下面两句间写一个合适连接方式：The new route is shorter. It is closed for repairs today.','The new route is shorter. However, it is closed for repairs today.','两句转折用However；also不符。连接副词不能随意只用逗号拼接独立句。'),
('0023','用because合并，不再加so：The room was being painted. We moved the meeting online.','We moved the meeting online because the room was being painted.','because标明原因；英文学句通常不用because...so重复连接。'),
('0024','写一个三句段落：观点为“反馈应具体”，例子为指出论据与观点脱节，解释这种反馈为何有用。','Useful feedback should be specific. Instead of saying an essay is confusing, a reader can point out where an example fails to support the main idea. This gives the writer a clear place to begin revising.','主题句→具体例子→作用解释，三句围绕一个中心。'),
('0025','为介绍读书交换角的短文写一个开头和一个结尾，不新增题干未给的奖品。','Opening: A new book-exchange corner now welcomes readers near the library entrance.\nEnding: Bring a book you value and discover a story someone else recommends.','开头交代活动，结尾邀请行动；不用不相关升华或虚构奖品。'),
('0026','把绝对说法“Everyone should study with music”改为有边界的建议，并给出自测办法。','Music may help some students feel comfortable, but its effect can differ. Compare your accuracy with and without music over several sessions before choosing.','限制some/may，用实际准确率比较，不保证所有人有效。'),
('0027','根据虚构结果写两句：安静条件正确8题，有音乐正确6题；不可推出音乐总有害。','In this short trial, I answered eight questions correctly in silence and six with music. The difference describes this attempt, but it does not prove that music always harms learning.','观察与普遍因果结论分开；trial条件明确。'),
('0028','读情境并标注人物、地点、时间、问题、行动、待解决点：At closing time, Nora found a signed form outside the library. Its owner had already left. She took it to the desk, but the office phone was not working.','人物Nora及未出现的失主；地点图书馆外/服务台；时间关门时；问题遗失签名表；行动送到服务台；待解决：怎样联系失主、归还。','六要素抓叙事约束，续写行动要围绕表格归还，不突然换主线。'),
('0029','给定段首1：Nora noticed a name on the form. 段首2：The next morning, the owner arrived at the desk. 设计两段各2–3个动作，确保第一段结尾能接第二段。','段1：读出名字→通过学校登记处留下领取通知→将表格妥善保管。段2：失主到服务台→核对身份后归还→对及时帮助表示感谢。','段首2要求次晨失主出现，第一段要有通知或查找的衔接，不能写失主永远离开。'),
('0030','把“She was nervous”改为两个具体动作，不堆砌夸张生理描写。','She folded the corner of her notes, then smoothed it flat. Before speaking, she took one slow breath and looked towards the first row.','动作服务上台情境；紧张不是必须写心脏爆炸等失真反应。'),
('0031','完成两句情绪转变：人物起初因晚到失落，朋友给她留了座位，她重新加入讨论。不要突然写改变全世界。','Her disappointment eased when she saw the empty chair beside her friend. She sat down, opened her notebook and began to listen.','触发事件→情绪变化→行动表现，收束在具体故事。'),
('0032','找出并修正：Seeing the lost child, her bag was put down. She go to him and asked where was his mother.','Seeing the lost child, she put down her bag. She went to him and asked where his mother was.','分词主语she；过去式went；间接问句陈述语序his mother was。'),
('0033','把“她慢慢松开攥紧的纸条”写成英语，并归入可检索的素材类别。说明适用情境。','She slowly loosened her grip on the note.\n类别：动作＋情绪变化；适合紧张缓解或决定放手的情境。','素材记录意义、搭配和使用条件，不是任何场景直接粘贴。'),
('0034','将错误句“He very happy because win race”分别修成基础正确句和增加一个细节的句子。','基础：He was very happy because he had won the race.\n加细节：He smiled at his teammates, still hardly believing that he had won the race.','先补谓语与从句，再加相关细节；语言准确优先于所谓高级表达。'),
('0035','为晚还书写一句承担责任的道歉和一句具体补救，设定周二午休送到图书馆门口。',"I'm sorry I failed to return your book as promised. I can bring it to the library entrance during Tuesday's lunch break.",'承认未守约而不推责；时间地点可执行。'),
('0036','写发言开头：主题是小问题的价值，以一个自然的听众问题开场。','Good morning, everyone. Have you ever stayed quiet because your question seemed too simple?','场合问候＋相关问题；不是Dear Sir or Madam邮件格式。'),
('0037','用两句介绍活动：图书交换角周五图书馆入口开放，带一本书和推荐便条。','The book-exchange corner opens near the library entrance every Friday. Bring a book in good condition with a short note explaining why you recommend it.','第一句when/where，第二句how，信息完整可操作。'),
('0038','虚构调查：100人中45人选教室，30人选家中；写一句准确比较，且注明受访者范围为高一学生。','Among the 100 first-year students surveyed, 45 chose the classroom as their usual study place, compared with 30 who chose home.','45对30，范围是100高一受访者，不扩大至全校。'),
('0039','用并列结构合并：The volunteers checked the names. They arranged the chairs. They welcomed the visitors.','The volunteers checked the names, arranged the chairs and welcomed the visitors.','同主语三并列谓语形式一致，避免末尾变to welcome破坏结构。')]
for n,p,a,w in D:
    task('WRITE-'+n,p,a,w,['完成题目要求的交际/改写任务','句子主干完整，时态与主语一致','保持原信息，不为复杂而改意'])
full('CN-01','读后续写：遗落的表格',['WRITE-0028','WRITE-0029','WRITE-0030','WRITE-0031','WRITE-0032','WRITE-0033','WRITE-0034'],
'''阅读下面原创故事，依据两个给定段首续写约150词（练习目标，不是官方试题）。
Nora was leaving the school library when a sheet of paper slid across the steps. She caught it before it reached a puddle. It was a signed permission form for the next day's science visit. At the bottom, a note reminded students that the form had to be handed in before the office closed.

Nora looked around, but the other students were already walking towards the gate. She had promised her brother that she would meet him at the bus stop. For a moment, she considered leaving the form on a bench. Then she imagined someone searching for it and returned to the library desk.

The librarian checked the time. The office had just closed, and its phone was not working. “We can keep it safe here,” she said, “but we still need to let the owner know.” Nora turned the paper over, searching for a clue.

Paragraph 1: Nora noticed a name on the form.
Paragraph 2: The next morning, the owner arrived at the desk.''',
'''Nora noticed a name on the form. It belonged to a student in her science club. With the librarian's permission, she sent a message through the club's school account, explaining where the form was being kept. Then she called her brother and apologised for being late. Before leaving, she watched the librarian place the paper in a folder away from the edge of the desk.

The next morning, the owner arrived at the desk. He looked relieved when the librarian returned the form after checking his name. He had searched his bag several times the previous evening, afraid that he would miss the visit. Nora was nearby returning a book. When he thanked her, she smiled and pointed towards the office, which was now open. A few careful minutes had helped someone keep a plan that mattered to him.''',
['原文约束：纸质签名表、办公室已关、图书馆可保管、次日科学活动；不能写当天办公室仍正常办理。','第一段：认出名字→合适渠道通知→保管并处理迟到；第二段：领取→前晚焦虑解释→及时上交。','不要将范文当唯一情节；合理的登记处/社团通知都可，但不能无缘无故出现失主。'],
['人物和时间线连贯','第一段为次晨领取提供原因','两段均沿用给定首句','情绪通过行动表现','结尾解决归还与办理，不突兀拔高'],kind='continuation')
full('CN-02','读后续写：停下来的模型车',['WRITE-0028','WRITE-0029','WRITE-0030','WRITE-0032'],
'''根据原创故事及两个段首续写约150词。
Our class had spent three weeks building a small model car for the school fair. I had designed the bright blue cover, while Ben worked on the wheels. We practised explaining how the car moved, and I secretly hoped ours would be the most impressive display.

Ten minutes before visitors entered, the car stopped halfway along the table. I pressed the switch again, but nothing happened. Ben suggested removing the cover to check the connection. I refused at first. The cover had taken hours to paint, and I was afraid we would damage it.

Our teacher came over but did not fix the car for us. She asked what we wanted visitors to learn from the project. I looked at our display card. Under the title, we had written, “Testing an idea and improving it.” The words suddenly seemed more important than the paint.

Paragraph 1: I took a breath and helped Ben lift the cover.
Paragraph 2: When the first visitors reached our table, we were ready to explain what had happened.''',
'''I took a breath and helped Ben lift the cover. We placed it carefully beside the display card. A wire had come loose near the battery holder. Ben showed me the connection, and we secured it together. This time, the car moved, although it still slowed near the end of the track. We wrote down that observation instead of hiding it. There was no time to make the cover perfect again.

When the first visitors reached our table, we were ready to explain what had happened. I described the failed test, and Ben showed them the part we had checked. One visitor asked why the car slowed down. We admitted that we needed another trial to find out. To my surprise, the questions made our table feel more interesting, not less. I still liked the blue cover, but I was prouder of the thinking we could now show beneath it.''',
['冲突不是必须拿奖，而是外观与排障取舍。','首段解决可见连接问题，可保留速度未知原因；第二段展示诚实解释，避免突然写永动机。'],
['修复方式与原文电路合理相关','主角态度转变有铺垫','未知问题不假装全部解决','保持两段首句'],kind='continuation')
full('CN-03','读后续写：留给朋友的空位',['WRITE-0029','WRITE-0030','WRITE-0031','WRITE-0033'],
'''根据原创故事及两个段首续写约150词。
I had promised to attend my friend Maya's first public reading. All week, she had practised the opening lines with me during lunch. “Just sit near the front,” she said. “It will help to see a familiar face.”

On the afternoon of the event, our bus stopped behind a road closure. The driver could not say when we would move. I sent Maya a message, but her phone was already switched off. Through the window, I could see people walking towards the community hall. I asked the driver whether passengers could leave safely. He opened the door at the next approved stop, and I hurried along the pavement.

When I reached the hall, I heard applause. My heart sank. Had I missed the moment I had promised to share? A volunteer held the side door open, and I slipped quietly into the room.

Paragraph 1: Near the front, one chair was still empty.
Paragraph 2: After the reading, Maya walked towards me.''',
'''Near the front, one chair was still empty. Maya's bag rested beside it. I sat down just as the organiser invited her to the microphone; the applause had been for the previous reader. Maya searched the room, and her eyes stopped on mine. I gave her a small nod. Her first words were quiet, but soon she found the rhythm we had practised. I listened without reaching for my phone.

After the reading, Maya walked towards me. “I thought you might not make it,” she said. I explained the road closure and apologised for worrying her. She glanced at the empty chair, now pushed back under the row. “I kept it anyway.” We laughed softly, and she showed me the page where her hands had creased the paper. I had not arrived as early as I hoped, but I was grateful that I had still been there to listen.''',
['掌声不必等同Maya结束，可合理解释为上一位；须与原文未明示人物一致。','不要让主角危险穿车流；安全下车信息已给，行动沿人行道。'],
['解释掌声与入场时机','保留朋友支持主题','情绪和动作自然','结尾不生硬追求宏大教训'],kind='continuation')

# Versioned correction for the expired CN-01 submission deadline.
from .writing_continuation_reading import amend_writing_materials
amend_writing_materials(MATERIALS)

# Reference-only version-2 corrections; prompts and original data remain fixed.
from .writing_chart_materials import amend_writing_sources as amend_chart_sources
amend_chart_sources(MATERIALS, QUESTIONS)

# Original 8/6 prompt retained; reference-only version 2.
from .writing_cause_comparison import amend_writing_sources as amend_cause_sources
amend_cause_sources(MATERIALS, QUESTIONS)
