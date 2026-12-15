"""Original explain-first reading and writing demonstrations for 12 existing IDs.

All passages, prompts, drafts and revisions are fictional teaching material.
They are worked demonstrations, not unseen tests, official examination texts,
or independently teacher-reviewed lessons. Primary references below support
specific language/paragraph principles, not scoring promises or passage facts.
"""

from .teaching_guides import concept, example, contrast, guide


READWRITE_GUIDES = {
    'READ-0006': guide(
        '先一起把整篇读成一条线，再看主旨答案。主旨不是文章出现最多的那个词，也不是默认抄第一句或最后一句；它要说清“围绕什么，作者主要讲了什么”。下面两篇都先示范段落之间怎么连起来。',
        [
            concept('主题词点明对象，主旨是一项完整陈述', '如果文章多次出现 noticeboard，只说“布告栏”还没有告诉别人作者的意思。要继续问：是在介绍制作过程、讨论它的问题，还是说明一次改造带来的改变？把主题补成“谁通过什么改变了什么”，再检查是否符合全文。'),
            concept('给各段写内容和工作两个标签', '“写学生没看通知”是内容；“提出需要解决的问题”是工作。前者帮你读懂句子，后者帮你理解文章为什么把这一段放在这里。例子、限制、结果都可以服务同一条主线。'),
            concept('覆盖主要推进，不平均复述所有细节', '一篇文章用了一个小故事引出改进方案，主旨不必保留故事人物姓名、每个数字，却必须保留方案解决的问题。删一个细节不影响主线；删掉转变或结论后意思改变，通常说明删掉了重要内容。'),
            concept('候选概括要检查大小和态度', '过窄只讲一段；过宽把一个班推成所有学校；偷加态度把“有一些帮助”写成“彻底解决”。用每段证据检查候选概括，不把首尾位置当正确保证。'),
        ],
        [
            example('布告栏增加信息，还是让信息能被使用？', '''原创完整示范短文，先跟着讲解读，不要求先选答案。
[1] When the art club changed its meeting room, half its members went to the old room. The new location was on the school noticeboard, between a sports result and a lunch menu. The information was there, but students had not found it.
[2] A student team asked classmates to look for three announcements. Several searched by date; others looked for club names. The team therefore added headings and put a short list of changes at the top. It kept the longer notices below for readers who needed details.
[3] During the next week, fewer students asked the office where meetings were being held. The team did not conclude that every student now read every notice. It continued collecting questions and moved unclear announcements to a more visible position.
示范问题：What is the passage mainly about?
A. A school team made notices easier to find and kept checking the result.
B. An art club decided to stop changing meeting rooms.
C. Short notices always provide all the information students need.
D. Schools should replace every noticeboard with an online service.
读词提示：announcement＝通知；headings＝栏目标题；visible＝容易看见的。''', [
                ('先讲清第一段的问题', '学生走错教室，并不是学校没发布信息，而是信息混在不同内容之间不容易找到。第一段承担“暴露信息查找问题”的作用，不是在批评艺术活动本身。'),
                ('找中间段怎样回应问题', '学生按日期或社团名搜索，团队因此加栏目标题和顶部变更清单，同时保留详细通知。核心是重新组织信息，不是删去所有长内容。'),
                ('把结果和限制一起接回', '第三段办公室被问路的次数减少，是初步结果；仍继续收集问题，说明改进还在调整。不能把 fewer questions 扩成所有人都能找到所有通知。'),
                ('逐项检查概括', 'A 连起了问题、重新组织和继续检查，覆盖三段；B 只抓艺术社团且加入停止换教室；C 抹去保留详细通知的安排；D 的网上服务全文未提。'),
            ], '选 A。全文说明一个学生团队如何根据同学查找通知的方式改进布告栏，并继续检查和调整，而不只是报告一次走错教室。', '换一篇文章，先分别写“问题是什么、发生了什么改变、作者怎样评价结果”。这只是本篇的有用框架，别强迫没有改进情节的文章也套同样三步。'),
            example('展示错误是否等于赞美错误？', '''原创完整示范短文。
[1] For a class display, Leo wanted to hang only the final drawings. His partner Ada placed an early sketch beside her finished picture. In the sketch, the chair legs pointed in different directions. A note explained how drawing guide lines had helped her correct them.
[2] Soon, other students added pairs of drawings. Visitors spent time comparing the versions and reading the notes. The display became less like a collection of perfect products and more like a conversation about decisions.
[3] Their teacher made one rule: an unfinished drawing needed an explanation of what the student had noticed or tried. A mistake alone did not show learning. Leo eventually added a first version of his own work, together with the change he would try next.
示范问题：哪句最能概括全文？
A. Every early drawing is better than its final version.
B. Explaining revisions can make a display reveal how students learn.
C. Leo and Ada disagree about which chair to draw.
D. Art teachers should stop showing finished work.
读词提示：sketch＝草图；guide lines＝辅助线；versions＝不同版本。''', [
                ('从人物事件找到共同主题', 'Leo 最初只想展示成品；Ada 展示草图与修改说明。第一段的对照是“只看成果”和“看见修改过程”，不是椅子款式的争论。'),
                ('解释第二段的变化', '其他学生跟着展示前后版本，访客比较决定与修改。成品仍然在，变化在于增加学习过程的解释。'),
                ('保留末段限定', '老师要求草图配说明，明确“犯错本身不等于学到东西”。主旨需要保留 explaining revisions，不能只概括为“错误越多越好”。'),
                ('用主线筛选范围', 'B 同时包含修改解释、展览形式和学习过程；A 把前后版本变成优劣绝对比较；C 偏离矛盾；D 凭空要求停止展示成品。'),
            ], '选 B。通过展示并解释修改过程，展览让参观者看到学生如何学习；作者没有说错误天然有价值，也没有反对成品。', '如果结尾给出一个条件，把它接进概括，而不是只摘结尾一个词。能解释前面故事为何被写出来的结论，才可能是全文主旨。'),
        ],
        [
            contrast('主题词：school notices', '完整主旨：通过重新组织并持续检查，让通知更容易查找', '重复词帮助确定谈论对象，段落间的联系决定作者主要说什么。'),
            contrast('末段补充一个条件', '把末段一句当作与前文无关的万能答案', '结尾要与前文一起解释，不享有固定正确优先权。'),
        ],
        ['不要因一个选项含有全文高频词就停止核验。', '不要用“促进社会进步”等宽泛大词盖住文章真正的小主题。', '文章有一个鲜明例子，不代表主旨只讲例子中的人、物、地点。'],
        ['各段内容 → 各段作用 → 一条共同主线 → 检查范围与态度。', '先用中文说完整意思，再判断英文选项是否保留它。'],
    ),

    'READ-0009': guide(
        '同一段里可能有计划的人、出钱的人、执行的人和提出批评的人。词都认识却选错，常常是把动作分错了主人。下面把人物关系和原文证据一项项配起来。',
        [
            concept('以“人物—动作—对象”为单位记信息', '不要只圈 fund、design、repair。写成“商店提供材料、学生设计、工作人员安装”，才能避免把同一项目里不同人的贡献混为一谈。人物还可能是机构、过去的团队或当前的团队。'),
            concept('主动被动可以换，角色不能换', 'A checked B 与 B was checked by A 的语法主语不同，执行检查的人仍是 A。判断改写时追踪实际做事者、接受者和动作，不要求选项主语必须长得与原文一样。'),
            concept('观点要附带说话人和时间', '负责人转述家长的担心，不表示负责人赞同。最初提议、最终决定、事后评论也不能混合。读 reporting verbs 周围的信息，确认是“谁说什么、后来有没有修改”。'),
            concept('归因可以简写，但不能转移责任', '“the club”概括该社团团队的共同安排有时合理；“the sponsor”替代社团就改变了主体。检查概括是否有文本支持，而不是把选项中每个未逐字出现的名称都判错。'),
        ],
        [
            example('谁提出、谁提供、谁安装？', '''原创完整示范短文。
[1] The school gardening club wanted clear labels for its plant beds. Mia drew a simple layout, and the members chose large letters after testing two designs with visitors. A local shop offered spare wooden boards, but it did not decide what the labels would say.
[2] The school caretaker cut the boards and attached them to short posts. Club members painted the words and placed the labels beside the plants under his guidance. Their teacher checked the spelling before the paint dried.
[3] In a thank-you note, the club named each contribution. “The boards made the project possible,” Mia wrote, “but the lettering was chosen by the students after the test.”
示范问题：Which statement accurately describes the project?
A. The shop chose the wording and tested it with visitors.
B. The teacher cut and installed all the boards alone.
C. The lettering was selected by club members after they tested designs.
D. Mia supplied the wooden boards from her own shop.
读词提示：caretaker＝校舍管理员；lettering＝标牌文字的字样；contribution＝贡献。''', [
                ('先按角色分组', 'Mia 画布局；社团成员测试并选大字；商店提供木板；管理员切板并固定在短柱上；成员刷字、摆放；老师查拼写。地点同为学校，不等于所有动作由老师做。'),
                ('还原选项 C 的被动', 'The lettering was selected by club members 还原为 Club members selected the lettering，执行者与第一段一致；after the test 也由第三段再次确认。'),
                ('识别“真动作配错人”', 'A 中测试确实发生，但不是商店做的；B 的切板属于管理员，老师只检查拼写，alone 也无依据；D 把 Mia 和提供材料的商店拼成了新身份。'),
                ('回读完整任务', '问题问项目分工，不能因感谢信称木板重要，就推成商店负责全部设计。重要程度不会自动改变具体分工。'),
            ], '选 C。社团成员在测试设计后选定字样。其余选项把真实出现过的动作或物品错误地安到另一人物名下。', '遇到多人项目，先把每个人能在原文中证明的动作列出来。被动句要看 by 后的施事，不能仅比较表面主语。'),
            example('报道里的意见究竟属于谁？', '''原创完整示范短文。
[1] A class considered sending its weekly newsletter by email. “It would save us time preparing copies,” said the editor, Nina. Mr Hall, the class teacher, asked the group to check whether everyone could open the files at home before changing the system.
[2] In the survey, several parents asked to keep a paper copy. The report quoted one parent: “I prefer to read school news away from a screen.” That sentence was a parent's preference, not a conclusion reached by the whole class.
[3] The class finally offered both formats. Nina said that preparing two versions took some extra work, but she supported the decision because it met different needs. Mr Hall thanked the students for listening; he did not announce a ban on email.
示范问题：Which view is correctly attributed?
A. Mr Hall believed no parent could open an email.
B. All students wanted to avoid screens at home.
C. Nina opposed the final plan because it involved extra work.
D. One parent preferred a paper copy because they wanted a break from screens.
读词提示：newsletter＝简报；format＝形式；attributed＝归属于某人。''', [
                ('给三类说话人贴标签', 'Nina 是编辑，最初说电子版可节省印制时间；Mr Hall 要求先检查使用条件；一位家长希望离开屏幕读消息。转述同一主题不等于赞同同一意见。'),
                ('保留提出检查与作出判断的区别', 'Mr Hall asked ... to check 是要求调查，不是判定无人能开文件。A 把调查问题改成全体否定结论，既换内容又加 no parent。'),
                ('追踪观点是否更新', 'Nina 后来承认双版本多些工作，但 supported the decision。C 把她提到的成本错当最终反对立场。B 把一个家长的偏好扩大给全班学生。'),
                ('核验正确归属和理由', 'D 的 one parent 对应被引用者，preferred a paper copy 与 keep a paper copy、away from a screen 相符；不必在原文里找到完全相同的一句话。'),
            ], '选 D。一位家长希望用纸质版，理由是想离开屏幕阅读。Nina 最终支持双版本，老师只是先要求核查条件。', '报道中的引号、said、asked、according to 都值得标出。先写“某人认为……”，再判断是不是题目所问人物的态度。'),
        ],
        [
            contrast('The students designed the sign.', 'The sign was designed by the students.', '表面主语变了，实际设计者没变，因此可以是同义表达。'),
            contrast('老师要求检查每个人能否使用', '老师断言每个人都不能使用', '提出待核查的问题并非宣布调查结论。'),
        ],
        ['不要因为选项含有全部熟悉的词，就忽略人物关系被重组。', '同一组织中的不同角色不能随意合并，尤其注意谁提出、谁批准、谁执行。', '一个人的旧意见与新决定可能不同，必须保留题干的时点。'],
        ['人物/机构 → 动作或观点 → 对象 → 时间，四项配对。', '允许句式变化，禁止事实角色被偷换。'],
    ),

    'READ-0010': guide(
        '错误选项常只多走半步：把部分人说成所有人，把可能说成必然，把一次小试验说成普遍结论。先看完整示范，学会给证据画边界，而不是背“有 all 就排除”。',
        [
            concept('范围有好几层', '核对对象是谁、人数多少、时间多长、在什么条件下、测量了什么。某个小组在一个星期里完成更快，不自动代表所有人长期学得更好；“速度”和“理解”本身也是两个不同指标。'),
            concept('确定程度不能擅自升级', 'may help 表示可能有帮助；helped these participants 描述这批人的实际结果；will help everyone 声称未来普遍有效。三者不是词汇替换关系。减弱结论有时仍可被支持，但还要检查题目是否要求准确概括。'),
            concept('无依据与被否定要分开', '原文没有提价格，不等于它免费；原文没有说谁获奖，不等于无人获奖。错误项可能“原文相反”，也可能“无法判断”；说明是哪一种，才能知道下一次该检查否定还是寻找证据。'),
            concept('绝对词要核验，不能一票否决', '如果原文明确说 Each of the six participants returned the form，那么 All six returned it 是合法改写。警惕 all、never、best 的理由是它们需要更强证据，不是它们天生错误。'),
        ],
        [
            example('八个人的尝试能说明所有人的成绩吗？', '''原创完整示范短文；以下人数是情境设定，不是研究结论。
[1] Eight members of a history club tried a shared outline for one short presentation. Six said that the headings helped them organise their notes. The other two preferred to make their own outlines because their topics needed a different order.
[2] All eight finished their notes by the club's Friday deadline. However, no earlier deadline had been used for comparison, and the teacher did not assess their final presentations during the trial.
[3] The club kept the outline as an optional starting point. Its report suggested trying it with another topic before deciding whether to use it regularly. It made no claim about examination scores.
示范问题：Which statement is supported?
A. The shared outline improved every participant's examination score.
B. All eight members met the Friday deadline for their notes.
C. Every student must use the same outline for every topic.
D. The outline made the group finish earlier than usual.
读词提示：outline＝提纲；optional＝可选择的；assess＝评价。''', [
                ('标出对象、期限与结果指标', '对象只有八位社团成员，任务是一次短展示的笔记。六人说组织笔记更容易；八人都按周五截止时间完成。没有测考试成绩。'),
                ('检查带 all 的正确候选', 'B 的 all eight 恰好对应原文 All eight，没有扩大到班级或全校；met the deadline 是 finished ... by the deadline 的改写。因此不能机械排除 all。'),
                ('区分“完成”与“更快”', '第二段明确没有此前的截止时间用于比较。D 把按时完成升级成比平常更早，缺比较基准，不被支持。'),
                ('查普遍效果与强制性', 'A 添了未测量的考试成绩，还把六人反馈变成每个人提高；C 与 optional 相反，又增加 every topic。结尾只建议再试，不宣布普遍规律。'),
            ], '选 B。八位成员都按周五截止时间完成笔记。A、D 缺乏相应效果或比较证据；C 还与自愿选用的安排冲突。', '把“多少人完成什么”写全。样本人数、期限和测量对象缺一项，都可能让选项看似相近却越界。'),
            example('可多借两天，不等于所有书都不限期', '''原创完整示范短文。
[1] During a four-week trial, the school library allowed students to renew ordinary novels online once, for an extra two days. Reference books still had to be returned by their original due date because classes shared them.
[2] A student could renew a novel only if nobody else had reserved it. If the book was reserved, the website showed a message asking the current reader to return it on time. Students without internet access could ask at the desk for the same check.
[3] The librarian said the change might reduce unnecessary visits to the desk. She had not yet counted those visits. The trial notice did not mention any change to overdue fees.
示范问题：Which statement stays within the evidence?
A. Every book can now be kept for as long as the reader wants.
B. The trial has already proved that desk visits will never be needed.
C. An eligible novel can be renewed once for two extra days.
D. Students no longer pay any overdue fees.
读词提示：renew＝续借；reserved＝被预约；overdue fees＝逾期费用；eligible＝符合条件的。''', [
                ('读清规则的对象与例外', 'ordinary novels 可以考虑续借，reference books 不可改变原到期日。A 把小说扩大为每本书，还把两天改成任意时长。'),
                ('把分散条件合在一起', '第一段 once、two days 与第二段 nobody else had reserved it 共同构成条件。C 的 eligible 需要理解为“没有其他人预约、符合上述试行规则”，不是所有小说都自动符合。'),
                ('分开预期和已测结果', '馆员只说 might reduce，且尚未统计。B 的 proved、never 连续升级，并与无网络者仍可到柜台办理相冲突。'),
                ('处理未提到的信息', '第三段说通知没有提费用变化；D 因而没有依据。正确解释是“无法据此判断是否改费”，不能反向宣布费用一定维持某个数额。'),
            ], '选 C。试行期间，符合预约条件的普通小说可以续借一次、多借两天。既不是所有书无限期，也不能确认到柜台次数或费用已经改变。', '遇到通知类阅读，把“允许什么、谁符合、可以几次、持续多久”放在同一张心中清单里，再核对选项。'),
        ],
        [
            contrast('All eight ... 与原文明示八人全部一致', 'All students ... 把八人扩大为所有学生', '绝对词是否错误取决于证据范围。'),
            contrast('没有统计柜台访问次数', '统计发现柜台访问次数没有减少', '缺少数据和数据证明无变化是不同的信息。'),
        ],
        ['不要把某项措施的预期用途写成已经证实的效果。', '不要把原文没说误判成原文否定。', '比较级要有比较对象和指标，最高级还需要相应比较范围。'],
        ['对象、数量、时间、条件、指标、语气强度，逐项对齐。', '每个干扰项说明究竟是扩大、添内容还是与原文冲突。'],
    ),

    'READ-0013': guide(
        '一道阅读题问的是“这篇文章允许我得出什么”，不是“世界上什么说法听起来合理”。你可以调动词义和日常语言理解，但不能把自己的猜想补成文章事实。两篇示范会区分直接证据、合理推断和无依据联想。',
        [
            concept('证据可能是一句话，也可能跨句相连', '某句给规则，下一句交代某人符合规则，两句合起来就能支持结论。没有一模一样的单句答案不等于没证据；关键是能展示完整推理链，而不偷偷加一个新前提。'),
            concept('相关话题不一定回答所问原因', '文章说移动工具箱是为了方便搬运，选项说运动有益健康，即使后者很合理，也没说明为什么移动工具箱。先精确问题对象、动作和时点，再判断相关性。'),
            concept('把推理中额外添加的一步说出来', '“用了电子表格→节省纸张→因此得环保奖”最后一步需要获奖信息。每当觉得某选项顺理成章，就问自己是否补了文章未说的事件、意图、情绪或因果。'),
            concept('不知道不等于相反', '原文没有解释颜色由谁选，就不能断言颜色随机，也不能断言由老师决定。依据不足的选项与明确矛盾的选项可以都被排除，但复盘时要分清理由。'),
        ],
        [
            example('为什么换成大字体标签？', '''原创完整示范短文。
[1] The equipment cupboard had labels written in small letters. During a busy rehearsal, students often took out the wrong box and had to return it before finding the right one. The drama teacher watched the process and asked them which labels they could read from the doorway.
[2] The students tested three sizes and chose the largest. They left the boxes in the same places, so everyone could still use the order they already knew. During the next rehearsal, they found most of the requested items without opening the wrong boxes first.
[3] The teacher kept a list of labels that still confused people. She planned to discuss those words with the club later. The report said nothing about buying new equipment or changing the cupboard's colour.
示范问题：Why did the club use larger lettering?
A. To help students identify boxes before taking them out.
B. To encourage every student to become a professional actor.
C. Because a supplier offered new equipment at a lower price.
D. Because bright colours are always the best way to decorate a room.
读词提示：rehearsal＝排练；cupboard＝储物柜；lettering＝字样。''', [
                ('先锁定题干动作', '问题问采用大字体的原因，不是问戏剧社的长远教育价值，也不是问购买器材。找 labels、read、wrong box 这条信息链。'),
                ('把前后证据连起来', '小字让学生从门口难以分辨，导致拿错；测试字号后更容易先辨认再取出。这支持 A，不要求原文出现选项每一个词。'),
                ('指出常识联想断在哪里', 'B 从戏剧活动跳到成为职业演员，无职业目标证据；D 从标签设计跳到装饰颜色且加入 always，与大字解决辨认问题无关。'),
                ('区分缺证据与直接反证', 'C 所说供应商和降价未出现，不能支持该原因。原文末段只说未报告购置，不需要进一步推断学校是否缺钱。'),
            ], '选 A。换大字体是为了让学生在搬出盒子前看清标识、减少拿错。其他说法要么换了问题，要么增加了文章没有的原因。', '问 why 时先用“发生的问题→采取的改变”连出原因。你觉得有益的其他结果，不能代替当事人在文章里的理由。'),
            example('没有一行原话，也能有可靠推断', '''原创完整示范短文。
[1] The media club kept its only voice recorder in a locked cupboard. Club members could collect it only while the supervisor was in the office. On Tuesdays, the supervisor left at 3:30 p.m. and did not return that afternoon.
[2] Ravi arranged a Tuesday interview for 4 p.m. at a room ten minutes' walk away. On Monday, he wrote a reminder to collect the recorder before the supervisor left. He also checked that the cupboard contained batteries and a spare memory card.
[3] Ravi had not interviewed the guest before. The club newsletter described his preparation but did not report the guest's opinion of him or the eventual quality of the recording.
示范问题：Which inference is best supported?
A. The guest would prefer Ravi to use a mobile phone.
B. Ravi had to collect the recorder before 3:30 p.m. to use it for that interview.
C. The interview was certain to produce an excellent recording.
D. The supervisor left early because she disliked interviews.
读词提示：supervisor＝指导老师/负责人；recorder＝录音机；eventual＝最终的。''', [
                ('提取两组前提', '第一段规定只有负责人在办公室才能领录音机，周二她三点半离开不再回来；第二段采访在四点开始，Ravi 想使用这台录音机。'),
                ('只补必需的连接', '要在当天下午四点采访使用它，就必须在负责人离开前领走。这是规则和时间共同推出的 B，不是凭空编出人物心理。'),
                ('检查准备能保证到哪里', '查电池和存储卡说明进行了准备，不保证录音质量。C 的 certain to ... excellent 比证据强。到场路线十分钟也不证明采访会成功。'),
                ('拒绝补写他人的偏好和动机', 'A 加入受访者偏好手机；D 加入负责人不喜欢采访的原因。文章没给这些信息，不能因它们“可能发生”就选择。'),
            ], '选 B。领取条件、负责人的离开时间和采访时间合起来支持这一安排。推断可以跨句，但不能把准备升级成成功保证，也不能凭空读懂人物内心。', '试着把答案前的“因为”写完整：如果必须加一条文中没有的心理或事件，推理可能越界；若现有规则和事实已足够，就不必执着于找一行原句。'),
        ],
        [
            contrast('规则 + 人物符合规则的事实 → 必要结论', '相关话题 + 自己的生活经验 → 猜出的剧情', '合法推断要能追溯每个关键前提。'),
            contrast('此选项现实中可能正确', '此选项回答本题且得到本文支持', '阅读选择需要第二项，不能只满足第一项。'),
        ],
        ['不要把常识禁用成“不能做任何推断”；跨句整合本来就是阅读的一部分。', '不能把文章未写到的人物情绪、经历、经济状况当已知。', '解释错误项时，不必证明它在世界上永远错误，只需说明它在本题缺什么证据。'],
        ['问题的对象与关系 → 相关证据 → 必需连接 → 有没有偷偷新增前提。', '回答“本文支持什么”，同时承认“本文没有告诉我什么”。'],
    ),

    'READ-0015': guide(
        '文章结构就是各段怎样一起完成一件事。先看每段新增了什么、回应了谁，再画关系；别先贴“说明文”标签，就要求它必须按照现象、原因、对策排列。',
        [
            concept('内容标签与功能标签要配对', '“纸质地图”是内容；“展示第一种方法的优点和限制”才是功能。若只给每段抄一个名词，仍不能判断作者为什么安排这个顺序。功能要用本篇前后段来验证。'),
            concept('同一种文体可以有多种结构', '叙事可从结果倒叙；说明可并列比较；议论可先承认限制再提出方案。文体帮助形成期待，但下一段实际写了什么才决定结构图，不能靠类型预测直接代替阅读。'),
            concept('比较结构先找共同维度', '两种方法都讨论使用条件、优点和限制，才构成可对照的展开。不能把第二种方法出现得晚误读为它必定更优，也不能把三个并列例子读成三个先后步骤。'),
            concept('段落作用题要联系前后', '一个故事可能引出问题，也可能为前文观点提供例证。做“Why does the writer mention ...?”时，把该段暂时拿掉，看看哪条解释或转折断了，再核对文本，不只回答故事本身讲了什么。'),
        ],
        [
            example('两个路线方案，为什么不选一个赢家？', '''原创完整示范短文。
[1] A student welcome team tried two ways to help newcomers find classrooms. Both used the same room list, but they gave users different kinds of help. The team observed one open morning before writing its report.
[2] Printed maps let families see the whole building at once. They could trace a route before moving. However, some visitors found the small room numbers difficult to read, and a late room change could not be added to maps already handed out.
[3] A help desk gave spoken directions and could explain the room change immediately. Yet a queue formed when several families arrived together. A person giving directions could help only a few visitors at a time.
[4] The report proposed using larger printed maps for the general layout and keeping the desk for questions and changes. It did not call either method a complete solution on its own.
示范问题：说明各段作用，并解释为什么第三段讨论排队。
读词提示：layout＝布局；queue＝队伍；on its own＝单独使用。''', [
                ('确认开头建立的任务', '第一段提出同一目标下的两种办法，并限定观察时间。它不是先宣布地图失败，而是为比较设定共同背景。'),
                ('给中间两段相同的功能框', '第二段：纸图的整体视野优势＋字体、更新限制。第三段：服务台的即时解释优势＋接待能力限制。二者并列比较，没有时间上的“先失败再成功”。'),
                ('把排队放回论证关系', '排队是服务台容量限制的具体证据，解释为何服务台不能完全代替纸图。它不是为了批评访客没礼貌，也不是与主线无关的热闹描写。'),
                ('检查末段如何利用比较', '末段把地图用于总体布局、柜台用于问题和变更，回应了两段各自的优缺点。由此结构是提出比较→方法一的利弊→方法二的利弊→组合方案。'),
            ], '第1段设定比较目标；第2、3段并列说明两种方法的优势与限制；第4段据此提出组合使用。第三段的排队说明服务台接待能力有限，为末段保留地图提供依据。', '比较文先找“双方都围绕哪些维度展开”，再看结尾是选择、组合还是保留问题。不要默认后出现的方法获胜。'),
            example('开头的失败故事怎样推动后面的规则？', '''原创完整示范短文。
[1] At the first meeting of a repair club, Tom took a broken toy apart so quickly that he could not remember where two screws belonged. A friend found a photograph taken before the repair, and they used it to put the pieces back.
[2] Afterward, Tom proposed photographing every stage of every repair. Some members objected that taking a picture after each tiny movement would interrupt simple jobs. They wanted a record that helped them rather than one that filled a folder.
[3] The club agreed to take a photograph before opening an object and whenever an unfamiliar connection was about to be separated. For familiar, simple steps, members could write a short note instead. The rule could be adjusted if a later repair revealed a gap.
[4] Tom now describes the first toy as a useful lesson in choosing what to record. The aim is to leave enough information for the next decision, not to collect the largest number of photographs.
示范问题：What role does the opening story play? 并画出全文的段落关系。
读词提示：screws＝螺丝；objected＝提出异议；connection＝连接处。''', [
                ('先理解具体困难', 'Tom 拆得太快而忘记螺丝位置，照片帮助复原。故事暴露记录不足的问题，不证明他没有维修兴趣或同伴比他聪明。'),
                ('追踪从故事到提议', '第二段的 photographing every stage 直接回应第一段缺记录；成员异议又提出“记录过多也会打断工作”的限制。'),
                ('说明第三段的修正作用', '第三段既保留关键照片，又允许简单步骤写短注，是在问题与异议之间修正方案。不能说第二段只是无关的抱怨。'),
                ('检查结尾回扣哪条主线', '末段回到 Tom 的学习：选择足以支持下一步的记录。结构是事件暴露问题→提出全面方案并遇到异议→有条件的修正版→提炼经验。'),
            ], '开头故事用一次具体失误引出“需要怎样记录维修过程”的问题，并为后文方案讨论提供动机。全文不是单纯按时间记一次修理，而是由经历推动规则的提出、修正和总结。', '故事出现在首段时，找后文有没有回应它的词和问题；故事也可能在中间作例证，所以“故事一定是引题”不能当规则。'),
        ],
        [
            contrast('第2、3段分别分析两种办法', '第2段原因导致第3段结果', '段落相邻不等于因果，先看共同维度或因果证据。'),
            contrast('一段有很多具体细节', '该段用这些细节引问题、举例或限制结论', '段落作用要求说明细节在全文里做了什么。'),
        ],
        ['不要用固定文体模板替代实际段落关系。', '结构题的答案不由第二段开头或末段位置自动决定。', '只写“承上启下”太空，要说承接哪个问题、引向哪项内容。'],
        ['每段说什么 + 为全文做什么 → 找并列、递进、回应、限制等联系。', '结构图可以修改，必须服从新读到的证据。'],
    ),

    'READ-0017': guide(
        'but、however、although 像提醒你转弯的路标，却不会替你决定“谁的观点才是真的”。先读清转折连接的两件事，保留两边事实，再根据问题找重点。',
        [
            concept('转折修正的是预期，不一定否定前面的事实', 'The route was shorter, but it had more steps. 两边都可能成立。but 提醒“更短”没有带来想象中的“更轻松”，不是说路线其实不短。答原因或限制题时都可能需要前半句。'),
            concept('although 看从句边界，不只看左右位置', 'Although the route was shorter, it had more steps. 与 It had more steps, although the route was shorter. 都保留相同让步关系。although 后面是让步从句；主句可以在前，也可以在后，不能把“although 后面”固定当结论。'),
            concept('引语中的转折仍属于引语人物', '居民说“便宜，但不方便”，记者随后可能补充相反证据。必须跟踪说话人，不能见到 but 就把那句话直接当作者评价。作者也可能只报告双方，没有宣布支持谁。'),
            concept('题目决定需要哪一边的信息', '问优点，回答文本给出的优点；问顾虑，找限制；问整体态度，可能需要“肯定某点，同时保留条件”。不是所有题都只读转折后的半句。'),
        ],
        [
            example('保留优点，同时读懂限制', '''原创完整示范短文。
[1] The school tested a shorter route between its two buildings. Students walking without equipment reached the second building sooner. The route, however, included a narrow staircase that was awkward for anyone carrying a large instrument case.
[2] The music club tried it before a rehearsal. “It saves walking time, but we cannot carry the larger cases comfortably here,” said its leader. The club kept using the longer route with a ramp when moving instruments.
[3] The school left both routes open. Its notice described the staircase and the ramp rather than calling one route best for everybody. Students were asked to choose according to what they needed to carry.
示范问题：为什么音乐社仍走较长路线？文章是否否认新路线更短？
读词提示：instrument case＝乐器箱；ramp＝坡道；awkward＝不方便的。''', [
                ('划清转折两端', '新路线能减少普通步行时间；狭窄楼梯对携带大型乐器箱的人不方便。这是不同方面，不是后者推翻前者。'),
                ('按题目锁定使用者与条件', '问题问音乐社运乐器时的选择。第二段明确大箱子在楼梯不易搬运，旧路线有坡道，因此较长仍可能更合适。'),
                ('把人物引语和校方安排分开', '社长说的 we 指音乐社这类搬箱者，不代表全校每人；校方因此保留两条路，让学生按需要选择，而非宣布新路线毫无用处。'),
                ('作答时避免扩大否定', '只需说明搬大型箱子与坡道的关系；不能答“新路线其实更长”或“学校禁止使用新路线”，这些都不符合文本。'),
            ], '音乐社运大型乐器箱时走带坡道的旧路线，因为新路线的窄楼梯不便搬运。文章仍承认新路线对不带器材步行的学生较省时间，两条信息同时成立。', '读到 but/however 时写成“两边都成立，只是后者限制了什么预期”。如果文本确实否定前说，再明确被否定的是哪一个命题。'),
            example('although 放在后面，主要建议仍在前面', '''原创完整示范短文。
[1] “An online form is enough for everyone, although a few people say they prefer paper,” a student organiser told the newsletter. She wanted to stop printing sign-up sheets for the class walk.
[2] The reporter then described a different problem. Two classmates shared a family device and could not always use it before the sign-up deadline. Their concern was access at the required time, not a general dislike of technology.
[3] The newsletter concluded: “The class should keep a paper sign-up option, although the online form is convenient for many students.” It suggested placing one sheet beside the classroom door, where names could be added to the same list later.
示范问题：What does the newsletter finally recommend, and why?
读词提示：sign-up＝报名；access＝使用条件；convenient＝方便的。''', [
                ('先区分提议者与报道结论', '第一段学生组织者认为只用在线表格即可；这一说法在引号里，不能直接当报道立场。第二段开始补充无法随时用设备的情况。'),
                ('读出真实问题而不套偏好', '两位同学的问题是截止前不一定能用设备，不是讨厌科技。纸质选项的理由因此是保证报名途径，而不只是满足个人喜好。'),
                ('划出末句主从结构', 'The class should keep a paper sign-up option 是主句建议；although the online form is convenient ... 是后置让步从句，承认电子表格对许多人方便。主要建议在 although 前。'),
                ('同时保留结论与承认', '报道建议保留纸质途径，并没有要求取消线上表格，也没有否认它的便利。答案若只抓最后 convenient 就会把让步误读成主张。'),
            ], '最终建议保留一张纸质报名表，再汇入同一名单，因为部分同学在截止前无法保证使用设备。报道同时承认在线表格方便许多人，主张提供补充途径。', '将 although 从句暂时括起，找到主句在提出什么，再把让步信息接回。若有引语，还要追踪观点属于谁。'),
        ],
        [
            contrast('Although it is convenient, we need another option.', 'We need another option, although it is convenient.', '词序不同，主句都提出另一个选项；让步事实仍然保留。'),
            contrast('转折后是一位受访者的担忧', '作者综合全文证据作出的结论', '说话人身份不能由连接词替你决定。'),
        ],
        ['不要把“转折重要”背成“转折前全错、转折后永远是答案”。', 'although 不是 but；必须看它引导的从句边界与主句位置。', '整体评价可以同时含肯定与限制，不必硬分全赞成或全反对。'],
        ['谁在说 → 两边分别说什么 → 修正哪种预期 → 题目需要什么。', '读主从关系和全文证据，保留仍然有效的事实。'],
    ),

    'WRITE-0003': guide(
        '主体段难写，常常不是不会高级词，而是不知道一句话还缺什么。先把读者需要的信息写成简单句，再解释它怎么做、有什么用。下面从不够具体的初稿一步步改成完整邮件，你可以先照着理解，不必立刻独立写。',
        [
            concept('把要点变成读者要解决的问题', '“介绍活动内容”可拆成：参与者带什么、现场做什么、怎样与别人互动。“说明意义”再回答这些动作为什么有用。动作和意义互相对应，才不是一串 good、interesting、meaningful。'),
            concept('先保留题干事实，再决定可自拟细节', '时间、地点、数量、截止方式以题目为准。若题目允许自拟活动细节，可以加入合理的操作说明；没有授权就别添加费用、奖品、老师出席或确定结果。示范题中的自拟权限会明确写出。'),
            concept('展开有几种路，不必每点套两句', '可以补“做法＋用途”、举一个小例子，或说明条件和下一步。有的时间地点一句即可交代，有的建议需要两句解释。信息密度与清楚程度比机械句数更重要。'),
            concept('先让信息连接，再选连接词', '同一物品或动作的延续可以用 this note、the activity 等回指；真正增加并列信息才需要 also。若逻辑是目的，用 to ... 或 so that ... 等合适结构，不把每一句都用 Moreover 连起来。'),
        ],
        [
            example('把“活动很好”展开成看得见的参与方式', '''原创示范任务：写约100词邮件，邀请 Alex 参加本周五16:00、图书馆小阅览室的“物品故事分享会”。每人带一件安全、便于携带且对自己有意义的物品，讲两分钟它的故事；说明一种具体收获；请最迟周三回复。可自拟与题意一致的交流细节，但不可添加奖品或费用。
待修改初稿：
Dear Alex,
I invite you to our activity. It is on Friday in the library. We will share things. It will be very meaningful and very interesting. We can learn a lot. Please come and reply soon.
Yours,
Li Hua''', [
                ('逐项找缺口而不急着换高级词', '初稿有邀请目的，但漏16:00、小阅览室、物品要求、每人两分钟和周三回复。“share things”没讲清分享故事还是交换物品，“learn a lot”也没指出学什么。'),
                ('先写可控制的内容句', 'We will meet in the small reading room at 4 p.m. this Friday. / Please bring a safe, portable object that means something to you. / Each person will tell its story in two minutes. 三句先把具体任务立住。'),
                ('把意义接到活动机制上', '分享物品背后的记忆→别人更了解你的经历，这是可解释的收获。可补一个允许自拟的交流细节：听完问一个问题；不凭空承诺每人获奖或英语大幅进步。'),
                ('合并重复并准确收尾', '邀请句合入时间地点以省重复；主体保留物品要求、两分钟故事及交流用处；结尾把 soon 换成明确 by Wednesday。不是为了复杂而加入倒装。'),
            ], '''一种完整修改稿：
Dear Alex,
Would you like to join our object-story session in the library's small reading room at 4 p.m. this Friday? Please bring a safe, portable object that means something to you. Each person will have two minutes to tell its story, and listeners can ask a question afterward. Your object could help us understand an experience that we would not learn about in an ordinary introduction. I would love to hear your story. Please let me know by Wednesday whether you can come.
Yours,
Li Hua
核对：具体时间地点、物品要求、分享方式、收获和回复日期全部保留；没有把讲故事误写成交换物品。''', '换活动时，不要只替换活动名称。重新写出“读者怎么参与→这种参与为什么有用”，再选需要留下的细节。'),
            example('申请经历如何从空洞品质变成证据', '''原创示范任务：给校园迎新活动负责人 Ms Brown 写约100词邮件，申请担任图书馆引导志愿者。必须使用练习给定经历：上学期曾帮两位新同学查找书架，并画简图帮助他们下次自己找到；本周四午休可参加培训。不得增加证书、奖项或额外可用时间。
待修改初稿：
Dear Ms Brown,
I want to be a volunteer. I am helpful and excellent. I like the library very much. I have many experiences and I can do everything well. I hope you will choose me.
Yours,
Li Hua''', [
                ('先对准岗位需要', '题目是图书馆引导，不是任何志愿岗位。读者需要知道申请什么、有什么相关经历、何时培训。喜欢图书馆可以保留，但不能代替做过的事。'),
                ('把品质换成“做过什么”', '用给定事实写 Last term, I helped two new classmates find the right shelves. 再接 I drew a simple map so they could find the books on their own next time. 这两句比“excellent、do everything”更具体。'),
                ('解释经历与岗位的联系', '帮助找书和画图说明能把方向讲清，并考虑新同学下一次能独立使用。可写 This experience taught me to give clear directions，而不是编造自己精通所有图书分类。'),
                ('补培训信息并删夸大', '明确 Thursday’s lunch break，不能扩成每天下午有空。删 many experiences、do everything well，收尾感谢考虑申请，不以结果必然被选作承诺。'),
            ], '''一种完整修改稿：
Dear Ms Brown,
I would like to apply to be a library guide for the welcome event. Last term, I helped two new classmates find the right shelves and drew a simple map so they could find the books on their own next time. That experience taught me to give clear directions and check whether the person following them needed more help. I would bring the same care to this role. I am available for training during Thursday's lunch break. Thank you for considering my application.
Yours,
Li Hua
核对：岗位明确，经历没有超出给定事实，能力解释与岗位相关，培训时间准确。''', '写申请主体时用“一个相关行动→说明怎样做→联系岗位”，不必列三种自己无法证明的品质。真实任务中只使用本人真实经历。'),
        ],
        [
            contrast('The activity is meaningful.：只有评价', 'Listening to an object’s story helps us understand its owner’s experience.：说明意义怎样产生', '展开要增加可理解的信息，而不是重复评价词。'),
            contrast('每个要点都有落实', '每个要点一律两句且每句加连接词', '覆盖与逻辑是目标，句数和连接词数量不是目标。'),
        ],
        ['不要为了凑字数重复 important、interesting、useful。', '题干写“必须带”的东西不能改成可选，明确回复日期不能模糊成 soon。', '加入具体细节前检查是否题目给定或允许自拟，不把虚构范文经历当本人事实。'],
        ['清点要点 → 写短句 → 补操作/理由/例子 → 删重复 → 回查任务。', '一处细节若不帮助读者理解或行动，就考虑删掉。'],
    ),

    'WRITE-0007': guide(
        '建议信要让对方看完知道下一次具体做什么，而不是只收到“多努力、别担心”。先回应困难，再给能开始的小步骤，并解释它针对哪一个困难。建议的语气也要给对方留下选择。',
        [
            concept('先说准对方卡在哪里', '“学英语困难”太宽；“听懂单句但跟不上整段说明”才会导向合适建议。开头用一句复述问题，不擅自诊断对方懒惰、焦虑或能力差。'),
            concept('建议写成动作、起点和用途', '“Practise more”没有起点；“从一段很短的操作说明开始，标出 first/next/finally，再按顺序复述”说明做什么。理由解释这个动作为什么针对问题，而不是保证一定提高多少分。'),
            concept('可以礼貌直接，不必寻找最礼貌万能句', 'You could ... 可提出可选办法；You should ... 常用于建议；must 的必要性更强。选法取决于关系、任务和语境，不存在对所有情况都“最礼貌”的单一句型。少写连续命令和绝对保证。'),
            concept('给合理试用尺度，不增加未同意的承诺', '可以建议先试一小段、再根据困难调整。不要替写信人承诺每日陪练、付费课程或保证见效；结尾鼓励可持续尝试即可。题目要求两条建议，就让两条各解决一个明确问题。'),
        ],
        [
            example('跟不上说明，建议要改变处理方法', '''原创示范任务：Alex 说自己听短句能懂，但听一整段活动说明时会漏掉顺序。写约100词回复，表示理解，给两条具体建议并解释理由。这里讨论写信表达，不替代真实音频训练，也不宣称某方法必然提分。
待修改初稿：
Dear Alex,
Don't worry. English is easy. You must listen for two hours every day. You should remember every word. You will understand everything soon. Work hard and you will be the best.
Best wishes,
Li Hua''', [
                ('先删否定困难和保证效果的话', 'English is easy 没有回应漏顺序的实际问题；understand everything、be the best 是无法保证的结果。两小时也没有依据或与对方安排的联系。'),
                ('第一条先缩小材料与目标', '建议用一段短说明，重点听 first、next、finally，并记每步一两个关键词。目标是抓动作顺序，不是在一次听音中抄下所有词。'),
                ('第二条让检查产生下一次行动', '听后用自己的话复述步骤，再用可用的文字稿核对哪一步漏掉；把那一小段重听。理由是定位具体遗漏，而不是无目的把整段重复许多遍。'),
                ('使用建议口吻与可调整结尾', '用 could，保留尝试空间；承认开始漏步骤正常，不把文字示范当已经做完听力。完整信中两条各有做法和用途。'),
            ], '''一种完整修改稿：
Dear Alex,
I understand how hard it can be to follow several instructions when you miss their order. You could start with a short recording and note one or two key words after signals such as first, next and finally. This gives you a simple route through the information. After listening, try explaining the steps in your own words, then check an available transcript for the step you missed. Replay that part before trying the whole recording again. You do not need to catch every word on the first attempt.
Best wishes,
Li Hua
核对：两条建议分别帮助抓顺序和检查遗漏，未把“多听”当唯一解释，未承诺分数或练习时长。''', '下一封建议写作先画“具体困难→对应行动→为何针对困难”。如果删掉理由后建议还能适用于任何问题，说明建议可能太泛。'),
            example('笔记越抄越长，怎样给可执行建议？', '''原创示范任务：朋友 Sam 写信说，他复习时抄了很长的笔记，却找不到重点。写约100词回复，给两条可尝试的办法并说明用途。不要要求丢弃现有笔记，不承诺替他每天整理。
待修改初稿：
Dear Sam,
You should make better notes. Notes are very important. You should write less and study more. I will organise all your notebooks every evening. You can get perfect marks if you follow me.
Yours,
Li Hua''', [
                ('把模糊目标换成具体缺口', '问题不是完全没记笔记，而是很长、查不到重点。先承认已有投入，再建议提高可查找性；不能简单命令“少写”而不说明保留什么。'),
                ('第一条设置可操作的取舍', '一小节结束后先写一个关键问题，再用两句回答。读者需要选出本节回答什么，避免整段照抄。把原笔记保留为补充，不违背题目限制。'),
                ('第二条改善查找而非重抄全部', '给已有笔记加短标题，并给仍不理解的地方画问号；下次复习可以先找问题处。理由与“找不到重点”相接，而不是无关地建议背更多单词。'),
                ('删除代为承诺和效果保证', '不承诺每晚整理，也不写 perfect marks。结尾建议先在一课上试，再调整；是给对方选择，不把个人方案当唯一正解。'),
            ], '''一种完整修改稿：
Dear Sam,
You have already put time into your notes, so you do not need to throw them away. After a short section, you could write one key question and answer it in two sentences. This may help you decide what the section is really explaining. For your existing notes, add short headings and mark unclear points with a question mark. You can then find those points quickly instead of copying everything again. Try these changes with one lesson first and keep the parts that help you.
Yours,
Li Hua
核对：两条建议有动作和用途，保留现有笔记，语气友好，没有替写信人增加陪学承诺。''', '建议对方修改习惯时，可以先提供一个小范围试用，再让对方观察是否有帮助；不要把同一固定练习量强加到所有问题上。'),
        ],
        [
            contrast('You must do this and you will succeed.：强制并保证结果', 'You could try this with one lesson first.：提供具体可试办法', '建议的确定程度要与证据及关系相称。'),
            contrast('You should write better notes.：复述目标', 'Add short headings so you can find unclear points.：说明行动与用途', '建议需要跨过“想变好”到“下一步怎么做”的距离。'),
        ],
        ['不要用 Don’t worry 随手抹掉对方的实际困难；可以简单表达理解。', '两条建议应有区别，不把“多读、多多读”当两条。', '礼貌不是把一句话加到极长，而是尊重对方、讲清理由并避免强加。'],
        ['回应具体困难 → 两条可执行行动 → 分别说明用途 → 合理鼓励。', '检查有没有无根据承诺、未授权付出或与问题无关的套话。'],
    ),

    'WRITE-0011': guide(
        '通知是给别人按它行动的。先保证读者不会走错地方、误看时间、漏带东西，再考虑句式。变更通知尤其要说清“改了什么、哪些照旧”，改期或换地点并不等于活动取消。',
        [
            concept('先建一份事实清单', '记录活动、对象、日期、时间、地点、参加方式、要带什么和截止条件。只填写题目给出的信息；没有提供联系号码或报名网站，就不要编一个。题目允许自拟的部分另行区分。'),
            concept('变更要把旧安排和新安排对应起来', '延期是时间变化；换场地是地点变化；取消是活动不举行。写 moved to、postponed until 或 cancelled 前先确认事实。“时间不变”也要明确，避免读者以为日期和时间一起变了。'),
            concept('主动、被动和祈使句各有用途', 'The talk will be held ... 突出活动；We will meet ... 说明组织者和参与者；Please bring ... 直接告知行动。被动由适当形式的 be 与过去分词构成，但通知不要求每句被动。语态选择服务信息焦点。'),
            concept('要求、选择与确认不要互相偷换', '题目要求每人带笔记本，就写 Please bring ...，不能加 if you like 变可选。题目没要求个人回复时，群体通知不必强加人人确认；署名和格式按具体任务，而非所有通知只有一种外形。'),
        ],
        [
            example('只改地点，为什么不能写 cancelled？', '''原创示范任务：为学生会写约90词通知。周六上午9:30的故事工作坊因阅览室维修，由图书馆阅览室改至教学楼204室；日期、开始时间、活动内容均不变；每人须带一本笔记本，9:20前到新教室。不可自行增加报名步骤。
待修改初稿：
Notice
The story workshop is cancelled because of repairs. It will be held in Room 204 on Sunday. Please come early. You can bring a notebook if you like. Please reply to me at once.
Student Union''', [
                ('先纠正会影响行动的事实', '活动只是换地点，cancelled 错；题干为周六，Sunday 错；新地点需说明教学楼204室。先修这些比换词更重要。'),
                ('把变更和不变并列写清', '用 will take place in Room 204 ... instead of ... 表示换地点；明确 will still start at 9:30 a.m. this Saturday，避免读者把变更误读成改期。补活动内容不变。'),
                ('把模糊或可选要求还原', 'come early 改成 arrive by 9:20 a.m.；notebook 是须带物品，写 Please bring a notebook，删 if you like。这些不是润色偏好，而是题意边界。'),
                ('删去未要求流程并完成通知', '题目禁止新增报名，reply at once 没有依据，删除。可以简短感谢配合，不必为了“通知模板”加入私人邮件称呼或强制确认。'),
            ], '''一种完整修改稿：
Notice
The story workshop will take place in Room 204 of the teaching building instead of the library reading room because the reading room is under repair. The workshop will still start at 9:30 a.m. this Saturday, and the programme is unchanged. Please arrive at the new room by 9:20 a.m. and bring a notebook. Check the new location before setting out so that you can arrive on time. Thank you for your understanding and cooperation.
Student Union
核对：周六9:30、教学楼204室、9:20前到、必带笔记本、内容不变；没有把换教室写成取消或改至周日。''', '改任何安排前先做“旧值→新值／保持不变”清单。写完从读者视角检查：我到底哪天几点去哪里，必须带什么？'),
            example('新活动通知也不必句句被动', '''原创示范任务：为英语社写约90词通知，招募同学参加周三12:30在图书馆入口处进行的新生导览练习。参与者需于周二午休结束前到班长处登记，并带校园地图；活动是练习导览，不是正式考试。题目允许说明“轮流解释路线并互相提问”的练习方式。
待修改初稿：
Notice
A wonderful activity will be held. You must come because it will make everyone an excellent guide. There is a test at the library. Bring anything you need. We hope you will enjoy it.
English Club''', [
                ('从宣传形容词回到通知信息', 'wonderful 没告诉读者做什么，漏周三12:30和图书馆入口。先写邀请参加 guide practice，明确是练习，删 test 和必成优秀导游的保证。'),
                ('将三类行动按实际次序安排', '读者先报名，再按时到地点，最后参与轮流讲解。通知可以先突出活动时间地点，再交代报名和物品，但每一步条件要能找到。'),
                ('把语态用于合适位置', 'We will meet ... 简洁交代集合，Please register ...、Bring ... 清楚告知动作；无需把祈使句硬改成冗长被动。“正式”不能成为模糊责任的理由。'),
                ('检查报名边界与练习性质', '登记对象是班长，截止周二午休结束，不得改成给社团发邮件或现场报名；地图必带。说明轮流与提问，让活动内容具体，也避免误解为考试。'),
            ], '''一种完整修改稿：
Notice
The English Club invites students to practise giving campus tours to newcomers. We will meet at the library entrance at 12:30 p.m. this Wednesday. During the session, participants will take turns explaining a route and asking one another questions. This is a chance to practise clear directions, not a formal test. Please register with your class monitor by the end of Tuesday's lunch break and bring a campus map to the session. We look forward to practising with you.
English Club
核对：集合时间地点、登记对象与截止时间、必带地图、练习性质全部明确；主动句、祈使句都服务具体信息。''', '通知写完遮住标题再读：正文是否独立说明“什么活动、何时何地、怎样参加”？标题不能替代正文遗漏的重要信息。'),
        ],
        [
            contrast('The workshop has moved to another room.：换场地仍举行', 'The workshop has been cancelled.：该活动取消', '一个词可能改变别人行动，先核对事实再选择表达。'),
            contrast('Please bring a notebook.：明确要求', 'Bring one if you like.：可自行选择', '语气礼貌不等于把必需条件改成可选。'),
        ],
        ['不要为固定三步模板凭空增加致歉原因、个人回复或报名渠道。', '时间日期检查两遍，保留没有变化的安排。', '被动语态不是通知的唯一合法语态，也不是客观可信的自动保证。'],
        ['读者行动清单 → 变更与不变 → 内容完整 → 语言清楚 → 事实复核。', '一份好通知能让读者按它找到地点、带齐物品并正确参加。'],
    ),

    'WRITE-0024': guide(
        '段落不是把几句英语放在一起，而是让这些句子共同完成一个清楚的意思。说明段可以围绕观点展开，故事段可以围绕一个行动推进；不是每段都要先写抽象主题句。',
        [
            concept('先决定本段要完成什么', '说明段可以解释一个好处，建议段可以落实一条办法，叙事段可以写人物如何作出决定。若一句话与本段工作无关，即使语法正确，也可能要删、移到别段或改成相关内容。'),
            concept('细节必须支持同一个重点', '主题说“推荐便条能让读者展开交流”，就写便条提供了什么话题、别人如何回应。不能突然转去夸书架颜色而不解释关联。支撑不是重复主题词，而是展示它怎样发生。'),
            concept('主题句常有用，但位置和有无显写要看任务', '对初学者，先用一句清楚的主题句常便于组织说明；也可先给场景再归纳。叙事段往往通过行动和对话显出中心，不需要开头宣告“本段说明友谊很重要”。'),
            concept('衔接可以靠信息推进', '新句接前句的人物、物品、问题或结果，就有联系。连接词只标关系，不能把互不相关内容变成有逻辑的段落。修改时逐句说“它怎样接前句、怎样服务本段”。'),
        ],
        [
            example('一个说明段如何从杂乱细节长成论证', '''原创示范任务：写一个约90词的英文段落，说明班级图书交换角里的“推荐便条”如何促成交流。允许自拟一张便条的内容作例子；不要声称调查发现或给出虚构统计。
待修改初稿：
Our book corner is good. There are notes in books. The shelf is blue and our library is big. Students can learn many things. Notes are important. I like mystery stories very much. Everyone will make many friends there. We should read more books. Reading is good for everyone.''', [
                ('一句话定本段中心', '本段只解释便条如何让人开始谈书，不承担介绍整个图书馆和劝大家多读书的任务。可先拟 Notes give readers a starting point for conversation。'),
                ('保留相关材料，删除旁枝', '保留书里有便条、谈悬疑故事的素材；蓝书架、图书馆大与交流机制无直接关系，删除。everyone will make many friends 是结果保证，也删除。'),
                ('加入能演示机制的例子', '便条可以提“哪条线索让我改变猜测”，下位读者能回应自己注意到的线索。例子让抽象 conversation 变成一个可以开始的问题，且明确是自拟情景而非调查。'),
                ('选择从中心到例子再到总结的组织', '修改稿先写便条给了谈话起点，再举例、解释、做有限总结。不是每句都加 First/Second；a note、a reader、this exchange 顺着同一内容推进。'),
            ], '''一种完整修改稿：
A recommendation note can give readers something specific to talk about at our book corner. Instead of simply writing “This is a good story,” a student could mention a clue that changed their guess about the ending. The next reader then has a question to explore and a reason to reply after finishing the book. The exchange may begin with a small detail, but it lets both readers explain how they understood the story. In this way, the note creates an opening for conversation rather than merely adding praise.
核对：中心是便条怎样启动交流；例子和解释均围绕它，没有跳到书架外观或保证交友。''', '检查段落统一性时，不只问“句子有没有相同词”，还问“它能解释、例证或限制本段中心吗”。不能服务中心的句子即使漂亮也可删。'),
            example('故事段不需要硬塞“主题句”', '''原创示范任务：把下列场景写成一个约90词的完整段落。已知：排练时，Emma 忘了下一句；同伴 Noah 手里拿着完整台词本；两人在小教室里练习，没有正式观众。写出 Noah 怎样帮她重新接上，并保持结尾只是一次排练继续进行。
待修改初稿：
Friendship is very important in our life. Emma forgot the words. Noah helped her. The classroom was very beautiful. They were good friends. Emma became the best actress in the world. Everyone cheered. I think we should help others. The rehearsal was good.''', [
                ('明确本段的具体工作', '本段需要把“卡住→获得适度提示→自己接上”写清，不需要先给关于友谊的普遍论断。Emma 成世界最佳、所有人欢呼超出小教室排练设定。'),
                ('围绕已有物件设计帮助', 'Noah 已有台词本，可找到前一句并读出来，让 Emma 接下一句；不要突然出现新老师、大舞台或失散亲人来推进故事。'),
                ('让细节承担因果', 'Emma 盯着同一行体现卡住；Noah 读前句提供线索；她低声试一次再以正常音量重复，显示重新接上。每个动作都让场景前进。'),
                ('用恢复排练收束而非硬升华', '最后回到两人继续排练，Noah 不抢她的台词。读者能从具体帮助看出关系，不必另加 Friendship is the greatest power 把范围突然放大。'),
            ], '''一种完整修改稿：
Emma stared at the same line without speaking. Beside her, Noah opened the script to the right page. He read the sentence just before hers, slowly enough for her to hear the cue. Emma tried her line in a whisper, stopped, and then repeated it in her normal voice. Noah lowered the script and answered with his own line. This time, their conversation moved forward. They were still in the small classroom, with more rehearsal ahead, but Emma no longer had to struggle through that moment alone.
核对：台词本起作用，帮助方式明确，人物自己重新接上；没有引入正式观众或夸大的成功。''', '续写每段先用中文写一个功能目标，如“得到提示后重新尝试”。再用动作实现它，而不是把功能目标直接翻成一条说教主题句。'),
        ],
        [
            contrast('说明段：观点→具体例子→解释联系', '故事段：受阻→合情理的帮助→继续行动', '不同段落目标可以使用不同组织方式。'),
            contrast('具体细节解释本段中心', '很多具体细节各说各的', '丰富不等于堆积，细节必须有工作。'),
        ],
        ['不要规定所有主题句必须在段首，也不要把所有叙事开头都改成议论。', '“连接词多”不等于连贯，先检查内容顺序。', '段落结尾可以完成一个动作或引向下一步，不必每段上升为人生哲理。'],
        ['本段工作 → 相关材料 → 合理顺序 → 逐句解释联系 → 删离题句。', '读者能说出这一段共同完成了什么，才算形成了段落。'],
    ),

    'WRITE-0030': guide(
        '动作描写不是给每个人都加心跳、手抖和暴雨。先问人物想完成什么、遇到什么小阻碍，再挑几个真正推动事情的动作。看完示范，你应能解释每个动词为什么留下。',
        [
            concept('动作链要有目标、阻碍与结果', '“捡起、打开、递出”只有在人物要完成的任务里才有意义。找钥匙可能是摸口袋、停下确认、把钥匙递还；不必把走路、眨眼、呼吸全部逐秒记录。'),
            concept('物品、空间和身体状态要连续', '人物已坐在桌前，下一句不能无缘无故站在河边。道具来自原文或合理近处，不能为了描写突然出现万能工具。动作先后也要现实：先找到断线处，才能把线重新连接。'),
            concept('精确动词要用得懂，普通词也可以', 'slide、hold、steady 能说清移动方式时值得用；不认识罕见动词就用熟悉词写明对象与方向。good、sad、walk 不是禁词；避免的是表达空洞和不合情境。'),
            concept('感官细节按作用选择', '纸板边缘弯下提醒人物需要托住，可服务行动；鸟鸣、风暴若与室内场景无关就应省去。情绪可以由停顿、语气、动作或直说表达，不必每段凑齐五感和身体反应。'),
        ],
        [
            example('把“递还钱夹”写成有转变的小行动', '''原创示范任务：原文设定 Mina 在空教室的桌上发现同学 Owen 的钱夹。她本想等他回来，但看见他在走廊来回找东西。钱夹一直在她手里，教室门开着。用约90词续写这一小段，结尾是物归原主，不能添加偷窃、现金数额或公开表彰。
待修改初稿：
Mina was nervous. Her heart pounded and the wind howled. She ran very fast. She helped Owen. He was very happy. Everyone clapped loudly. She learned that honesty is the greatest thing in the world.''', [
                ('先恢复原场景和目标', '人、物、地点已确定：Mina 拿着钱夹、Owen 在门外找。目标是及时归还，不需要暴风、围观群众或道德大奖。原文没有偷窃，不要把紧张写成犯罪内疚。'),
                ('将动作按可实现的顺序排好', '走到敞开的门口→叫 Owen 名字→举起钱夹让他看清→他核认→递还。每一步让下一步自然发生，而非跳过“谁怎么知道钱夹在哪”。'),
                ('选一两个有意义的小细节', 'Owen 停下翻口袋、呼一口气、接过物品，能够显示找回后的放松；Mina 用一句说明在哪里捡到避免误会。不必再堆手抖、泪流。'),
                ('把结尾收在已解决的问题上', 'Owen 把钱夹放进口袋并道谢，Mina 回教室。回到具体行动即可收束，不能凭空写全班鼓掌或宣布终身改变。'),
            ], '''一种完整修改稿：
Mina stepped to the open doorway and called Owen's name. He stopped checking his pockets. She held up the wallet so he could see it clearly. “I found this on a desk in the classroom,” she said. Owen looked at it, let out a breath and reached for it with both hands. “I've been looking everywhere. Thank you.” Mina passed it to him and waited while he slipped it into his pocket. Then she returned to the classroom while Owen checked that the wallet was safely in his pocket.
核对：走到门口、让对方认出、递还、放好形成连续动作；保留原文事实，没有新增围观或失窃情节。''', '替换情境时，先列人物当前位置和道具所在，再写通向目标的三四步。删掉任何不改变理解、节奏或结果的装饰动作。'),
            example('扶住展板：细节怎样解决问题', '''原创示范任务：两位学生为班级展示布置一块纸板。已知：纸板下沿开始弯曲，桌上有一把尺子和胶带，Amy 扶着上端，Ben 站在旁边。用约100词写他们怎样合作让纸板重新站稳；不增添危险工具、受伤或突然获奖。
待修改初稿：
The board fell. Amy was terrified and her heart exploded. Ben became a hero. He used his powerful hands and solved everything. The rain was pouring outside. They were excited and knew they could do anything in the future.''', [
                ('先保留原文问题的程度', '原文只是下沿开始弯曲，不能先改成彻底倒塌或灾难。“heart exploded”也不是此场景自然的紧张描写。目标是加固纸板，不是造英雄。'),
                ('让人物分工和现有工具起作用', 'Amy 继续扶稳上端，Ben 检查弯曲处，把尺子沿背面贴在需要支撑的下端。让尺子和胶带共同完成加固，避免一句 solved everything 跳过关键做法。'),
                ('选能反馈结果的感官信息', '尺子压在背面、胶带逐条固定、纸板仍轻晃后站稳，这些细节给人物是否松手的依据。屋外大雨与室内加固无关，删掉。'),
                ('用谨慎的测试完成行动链', '两人慢慢放手，先看是否站稳，再调整卡片。结尾只确认这次小问题解决；不能由一次修补推出未来无所不能。'),
            ], '''一种完整修改稿：
“Keep holding the top,” Ben said. He crouched beside the table and checked where the lower edge was bending. Amy kept the board steady while he laid the ruler against its back, across the weak part. He pressed one strip of tape over the ruler, then added another near its other end. They loosened their grip slowly. The board moved a little, but this time it stayed upright. Amy straightened the title card while Ben gathered the unused tape. Their display was ready for the class to see.
核对：已有尺子和胶带被合理使用，两人动作相互配合，测试后才松手；没有无关天气、受伤或奖励。''', '动作链可以用“发现具体问题→现有工具和协作→观察反馈→调整或收束”。这帮助设计，不要求每段固定四句。'),
        ],
        [
            contrast('He helped her.：结果过于概括', 'He read the previous line, giving her the cue she needed.：帮助方式清楚', '扩写优先补因果动作，不先堆身体反应。'),
            contrast('纸板晃动让人物继续扶稳', '室内修纸板却连续描写暴风骤雨', '环境或感官细节要与场景和行动有联系。'),
        ],
        ['不要为了生动使人物每次都发抖、流泪、心跳如雷。', '动作顺序、道具位置、人物能力要合理，不引入原文不支持的突变。', '写完回问“每个动作推动了什么”，删除纯粹凑词的重复。'],
        ['目标 → 当前位置与物品 → 小阻碍 → 有因果的动作 → 可观察结果。', '准确、连贯、贴合原文，比生僻动词和感官数量更重要。'],
    ),

    'WRITE-0032': guide(
        '检查续写时，先看故事有没有接上，再看句子是否准确。时态一致不是把所有动词一律改成一般过去时：先发生的事、当时正在发生的事、人物此刻说的话，需要各自合理的形式。下面直接对完整初稿做分轮修改。',
        [
            concept('第一轮查接续与事实', '核对两段给定首句、人物、物品、地点、主要矛盾和前文伏笔。第一段结尾要能走到第二段首句，不能靠突然换人或换时间硬接。首句原文按题目要求保留，不为了展示句式随意改写。'),
            concept('第二轮查每个动作的时间位置', '过去故事主线常用一般过去时；过去某点正在展开的动作可用过去进行时；回看更早的动作可用过去完成时。对话按人物说话当时表达现在、过去或将来。是否调整取决于时间关系，而不是全文只能一种形式。'),
            concept('第三轮查主谓、指代和句子边界', '给每个谓语找到主语，别让介词短语里最近的名词抢走一致关系。每个 he、she、they、it 都要有清楚所指；必要时重复名字。两个完整句不能只用一个逗号硬接，可以拆句或正确连接。'),
            concept('最后查词形、拼写与不必要改动', '先修能确定的问题，如 take 的过去式 took、receive 的拼写、缺失的谓语。不要最后一分钟把会用的普通词换成不确定的高级词；语法正确但逻辑不合原文的句子仍然要改。'),
        ],
        [
            example('从时间跳乱、指代不明到两段连贯', '''原创完整示范任务：前文里，Ben 和弟弟 Tom 在学校展示前发现纸桥一端松了。两人在桌边，抽屉里有胶带，Ben 打算先检查连接处。续写约140词，必须原样使用两段首句：
第一段：Ben opened the drawer and found the tape.
第二段：A few minutes later, Tom tried the bridge again.
待修改初稿（错误用于教学）：
Ben opened the drawer and found the tape. He take it to the table. The two ends of the bridge was loose. Tom holds one side while Ben pressed the tape down. Ben remembered the place where he puts the first strip earlier. He checked it too. They finished the repair, they put the bridge between two books. She was ready to try it.
A few minutes later, Tom tried the bridge again. He places a small toy car in the middle. The bridge stayed up. “It worked now,” Tom said. Ben smiles and puts away the tape. Everyone in the city called them the greatest builders. They never had any problems again.''', [
                ('先修接续和事实范围', '首句必须保留。前文只说一端松了，不能改成 two ends；Tom、Ben 没有 she 对象，应明确为 Tom。城市赞誉、从此没问题没有铺垫，删除，结尾收在纸桥通过这次测试。'),
                ('把动词放到各自时间线上', '主线 take→took，places→placed，smiles→smiled，puts away→put away；Tom 当时持续扶着一端，可写 was holding。Ben 回忆更早贴的胶带，用 had put，不能机械把所有动作改为同一种过去时。'),
                ('检查主谓和句子边界', '改成 One end ... was loose 与原文及单数一致。They finished the repair, they put ... 是两个完整句只用逗号连接，可写 When they finished the repair, they placed ...；明示 Tom 准备测试以消除代词混乱。'),
                ('把对话按说话当时理解', '测试后 Tom 要说“它现在撑得住了”，用 It works now。对话现在时并非时态错误；若人物回顾已经过去的事情，再结合具体时间选择相应过去形式。修改后继续保持小型展示情境。'),
                ('读两段交界与最后结果', '第一段把桥修好放在两本书之间并让 Tom 准备；第二段顺势试车。只有经过实际观察才说桥站稳，不能先用“修好一切”代替验证。'),
            ], '''一种完整修改稿：
Ben opened the drawer and found the tape. He took it to the table. One end of the bridge was loose. Tom was holding that side while Ben pressed a fresh strip of tape over the joint. Ben remembered where he had put the first strip earlier and checked that place too. When they finished the repair, they placed the bridge between two books. Tom was ready for another careful test.
A few minutes later, Tom tried the bridge again. He placed a small toy car in the middle and took his hands away. The bridge stayed up. “It works now,” Tom said. Ben smiled, but asked him to try the car once more before their class display. After the second test, they put away the tape and carried the model together, each supporting one end.
核对：给定首句未改；同一端松动被修复；时态表达主线、正在发生和更早回忆；结局限于本次测试。''', '给初稿动词标三类：主线、当时过程、更早回看。先说时间关系再改形式，不要把正确的 was holding、had put 或对话现在时也一起“统一”掉。'),
            example('主语中心和指代要查，不能只扫词尾', '''原创完整示范任务：前文里，Lena 前一天误拿了同学 Mei 的练习本，到家看到封面姓名才发现拿错，于是约 Mei 次日放学到教室门口归还。Mei 本来担心练习本丢了，Lena 没有读她的私人便条。续写约130词，原样保留两段首句：
第一段：At the classroom door, Lena saw Mei waiting.
第二段：Mei opened the notebook and smiled.
待修改初稿（错误用于教学）：
At the classroom door, Lena saw Mei waiting. The notebook with two loose sheets were in her bag. Lena took it out and give it to Mei. “I am sorry. I picked it up by mistake,” she said. Mei recieved it, Lena showed her the name on the cover. She told her that she had read every private note and now knew all her secrets.
Mei opened the notebook and smiled. Her notes was still inside. “I was looking for it all afternoon yesterday,” Mei said. Lena feel relieved. Because the problem was solved. They walked to the gate together. From that day, every student always trusted Lena with everything.''', [
                ('先修与前文冲突的内容', '题目明确 Lena 没读私人便条，初稿却说读遍秘密，必须删。末句全体永远信任也超出一次误拿与归还。Lena 应说明误拿并道歉，Mei 检查本子后放松即可。'),
                ('找主语中心，不看最近名词', 'The notebook with two loose sheets 的主语中心是单数 notebook，were→was；Her notes 是复数，was→were。不能因为 notebook 后挨着 sheets 就使用复数谓语。'),
                ('修词形拼写和句子连接', 'give→gave，recieved→received，feel→felt。Mei received it, Lena showed ... 不能只用逗号，拆成两句。Because the problem was solved 单独放在这里是缺主句的残句，可并入 Lena felt relieved because ...。'),
                ('分清真正错误与可保留表达', 'I was looking for it all afternoon yesterday 在人物对话里描述昨天下午的寻找过程，有合理语境，不必因“对话”一律换现在时。Lena had picked it up 可用于回看误拿，但原对话的 I picked it up 本身也成立。'),
                ('读一遍人物关系并完成结尾', '反复出现 she/her 时可以重复 Lena 或 Mei；Mei 打开自己的本子，Lena 因归还而放松。最后同行离开即可，不添加审读秘密、获奖或所有人永远信任的结论。'),
            ], '''一种完整修改稿：
At the classroom door, Lena saw Mei waiting. The notebook with two loose sheets was in her bag. Lena took it out and gave it to Mei. “I'm sorry. I picked it up by mistake,” Lena said. Mei received it with both hands. Lena pointed to the name on the cover and explained that she had noticed it when she reached home. She waited while Mei checked the notebook.
Mei opened the notebook and smiled. Her notes were still inside, and the two loose sheets were safe. “I was looking for it all afternoon yesterday,” Mei said. Lena felt relieved because the problem was solved. Before they walked to the gate, she checked the name on her own notebook and put it carefully into her bag.
核对：人物与练习本归属清楚；修正一致、词形、拼写、句界；保留有理由的对话时态；没有侵犯私人便条或凭空拔高。''', '错句修改分轮做：故事事实→时间与主谓→指代和连接→拼写。没有把握的复杂升级可以不做，保持已经正确且清楚的句子。'),
        ],
        [
            contrast('统一叙事参照：主线在过去，回忆更早可用 had done', '所有叙述动词都强改一般过去时', '一致指时间关系不打架，并非形式完全相同。'),
            contrast('The notebook with two sheets was ...：中心是 notebook', 'The notes were ...：主语是复数 notes', '主谓一致看真正主语，不能只看谓语前最近的词。'),
        ],
        ['检查首句是否按任务保留，也检查下一句能否接得上它。', '看到 because 从句要检查有没有主句；看到逗号要确认不是硬拼两个完整句。', '不要把结局一律改成获奖、掌声、永不出错；小故事可以用一个可靠的小改变收束。'],
        ['接续和事实 → 动作时间线 → 主谓与指代 → 句子边界 → 拼写。', '修订后再通读整篇，确保修对局部没有改坏情节或语气。'],
    ),
}


# Keep review status explicit here as well as in the shared guide constructor.
# These are demonstration lessons, not teacher-reviewed or assessment material.
for _guide in READWRITE_GUIDES.values():
    _guide['human_reviewed'] = False
    _guide['source'] = '原创读写分步示范与修改稿；所列一手资料仅核对相应语言原则，未经独立教师审校。'
del _guide


READWRITE_SOURCES = [
    {
        'title': 'British Council · Passives',
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/passives',
        'scope': 'READ-0009、WRITE-0011：主动被动改写保留动作参与者关系；被动形式及信息焦点。项目分工、通知情境与例句全部原创，不借此声称通知必须用被动。',
    },
    {
        'title': "British Council · Contrasting ideas: 'although', 'despite' and others",
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/contrasting-ideas-although-despite-others',
        'scope': 'READ-0017：让步关系、although 从句可置主句前后；转折不能机械变成固定答案位置。示范段落、人物意见与具体阅读推理全部原创。',
    },
    {
        'title': 'University of North Carolina Writing Center · Paragraphs',
        'url': 'https://writingcenter.unc.edu/tips-and-tools/paragraphs/',
        'scope': 'WRITE-0024：段落统一性、细节支撑中心和主题句位置可变化的基础原则；两份段落初稿、完整修改稿与叙事场景均原创，非改写该站示例。',
    },
    {
        'title': 'University of North Carolina Writing Center · Transitions',
        'url': 'https://writingcenter.unc.edu/tips-and-tools/transitions/',
        'scope': 'WRITE-0003、WRITE-0024：先整理内容关系再选过渡，连接词不能替代组织。所有活动、申请经历和教学修改步骤原创。',
    },
    {
        'title': 'British Council · Suggestions and obligations',
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/suggestions-obligations',
        'scope': 'WRITE-0007：could、should 用于建议，以及建议与必要性表达的区分；不声称某句型最礼貌，不引用学习效果保证。信件与建议情境原创。',
    },
    {
        'title': 'British Council · Past simple',
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/past-simple',
        'scope': 'WRITE-0030、WRITE-0032：过去事件叙述与动词过去形式；动作链和两段续写完全原创。',
    },
    {
        'title': 'British Council · Past continuous',
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/past-continuous',
        'scope': 'WRITE-0032：过去参照点正在展开的动作，特别是 was holding 与对话中的 was looking；不把叙事时态一致解释为所有动词一种形式。',
    },
    {
        'title': 'British Council · Past perfect',
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/past-perfect',
        'scope': 'WRITE-0032：从过去参照点回看更早的动作，例句中的 had put、had noticed；情节及说明原创。',
    },
    {
        'title': 'Purdue OWL · Proofreading for Errors',
        'url': 'https://owl.purdue.edu/owl/general_writing/the_writing_process/proofreading/proofreading_for_errors.html',
        'scope': 'WRITE-0032：主谓一致、从句残句及两个独立分句的逗号粘连检查；初稿错误、修订文本和所有具体人物故事原创。',
    },
    {
        'title': 'Purdue OWL · Making Subjects and Verbs Agree',
        'url': 'https://owl.purdue.edu/owl/general_writing/grammar/subject_verb_agreement.html',
        'scope': 'WRITE-0032：只引用插入的 with 等短语不改变主语数这一原则，支持 notebook with two sheets was 的检查；未将该页其他概括扩大为无例外规则，示范句原创。',
    },
]
