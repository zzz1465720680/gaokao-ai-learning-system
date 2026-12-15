"""Original explain-first demonstrations for four practical-writing lessons.

These fictional tasks are separate from CW-03, CW-04, CW-06 and CW-08.
Every demonstration includes its own facts, reader, draft, revision decisions,
complete final text and Chinese meaning. References support language usage,
not exam predictions, fixed sentence quotas or score promises. No independent
teacher review has been claimed. Integration belongs to the guide builder.
"""

from .teaching_guides import concept, example, contrast, guide


PRACTICAL_WRITING_GUIDES = {
    'WRITE-0009': guide(
        '申请信要帮助收信人判断一件事：这个人想申请什么，为什么可能适合，接下来怎样安排？先用自己能写稳的句子回答这些问题。下面的经历都是教学任务的虚构设定，不是你的真实经历，也不能不经核实搬进真实申请。',
        [
            concept('先确定申请对象，再写自己的条件', '把岗位或项目名称写清楚。申请某个岗位可说 apply for the position；申请做某事可说 apply to join the team。I want to join the team. 语法没有错，但在申请邮件里 I would like to join... 通常显得更委婉。委婉程度是语气选择，不是“简单句必错”的语法规则。'),
            concept('让一项经历回答岗位需要', '先写“我做过什么”，再解释它与工作有什么关系。例如，核对过照片说明里的姓名，可以支持认真检查标签的能力；不能因此宣称自己精通所有展览工作。需要几项条件取决于任务，不能为了凑两三条而编造证书、获奖或性格。'),
            concept('把经历、当前能力和可用时间分开', 'Last month I checked... 是一次过去经历；I can check... 是现在能做什么；I am available... 是何时可以参加。available 意思是“有空、可参加”；在 I am available 这个句子里不能漏掉 am。不要把一次班级练习写成多年工作经验。'),
            concept('具体安排比空泛保证更有用', '若题目要求写培训或值班时间，就明确日期、时段；若要求提出一个问题，就真的把问题写出来。Thank you for considering my application. 是礼貌收尾的一种办法，不需要再承诺“任何时间都能来”或“保证不会犯错”。'),
            concept('称呼与结尾照顾读者，格式服从任务', '知道收件人姓氏时，本课用 Dear Ms Hall, 或 Dear Mr Lewis,；不推测对方婚姻状态。Best regards, 是邮件里可用的一种结尾，题目已给称呼与落款则沿用。真实邮件可以加清楚的主题，但作文题只要正文时，不擅自增加主题、附件或地址。'),
        ],
        [
            example('申请照片展助手：把一次小经历连到岗位', '''原创虚构任务：你扮演学生 Chen Yu，给学校照片展负责人 Ms Hall 写申请邮件。岗位是照片展助手，工作包括摆放照片说明卡并核对姓名。你上个月在班级照片展示中把 12 张说明卡上的姓名与名单逐一核对；这让你练习了认真检查细节。你能参加本周四下午四点的说明会，并能在周六上午九点到十一点值班。写清申请、相关经历及上述两项时间，最后致谢。不添加获奖或其他工作经验。
简单初稿：Dear Ms Hall, I want to be an assistant at the school photo exhibition. I am careful. Last month I checked the names on 12 photo labels against a list for our class display. I can come on Thursday. I can work on Saturday. Thank you. Best regards, Chen Yu.
读词提示：photo exhibition＝照片展；label＝说明卡、标签；check ... against a list＝对照名单核对；briefing＝说明会；shift＝值班时段。''', [
                ('先圈出收信人需要判断的内容', 'Ms Hall 要判断的是你能否帮助摆放和核对说明卡，以及能否到场。初稿已经有一项有用经历，不缺“两条额外优势”；真正缺的是经历与岗位的联系、说明会准确时间和完整值班时段。'),
                ('开头直接申请，语气可以简单', '把首句写成 I would like to apply to be an assistant at the school photo exhibition.。would like to 后接 apply，apply to be 说明申请担任什么。原句 I want to be... 并非语法错误，改动是在给负责人写信时采用较委婉的表达。'),
                ('保留具体证据，再解释用途', '保留 Last month, I checked the names on 12 photo labels against a list for our class display.，不把 12 张变成 12 次工作经历。接上 This gave me practice in checking details carefully. I can help put out the labels and check the names.，从过去的练习连到岗位的两项工作，避免只说 I am excellent。'),
                ('补齐两种到场安排', '说明会用 I am available for the briefing at 4 p.m. this Thursday.；值班另写 I can work from 9 to 11 a.m. on Saturday.。from...to... 明确开始与结束；不能只留 Saturday morning，更不能扩成整个周末都有空。'),
                ('礼貌结束，并逐项回查', 'Thank you for considering my application. 感谢对方审阅，不假定已经被录用。最后核对岗位、说明卡两项工作、上个月班级展示、12 张、核对名单、两项可用时间都在。这里不需要附件，也不需要虚构“老师愿意推荐我”。'),
            ], '''Dear Ms Hall,

I would like to apply to be an assistant at the school photo exhibition. Last month, I checked the names on 12 photo labels against a list for our class display. This gave me practice in checking details carefully. I can help put out the labels and check the names.

I am available for the briefing at 4 p.m. this Thursday. I can work from 9 to 11 a.m. on Saturday. Thank you for considering my application.

Best regards,
Chen Yu

中文意思：Hall 女士，您好！我想申请担任学校照片展助手。上个月，在班级照片展示中，我对照名单核对了 12 张照片说明卡上的姓名。这让我练习了认真检查细节。我可以帮助摆放说明卡并核对姓名。我能参加本周四下午四点的说明会，周六上午九点到十一点也能值班。感谢您考虑我的申请。祝好！Chen Yu。''', '换一个岗位时，保留“经历怎样支持工作”的思考顺序，不照搬照片展经历。若任务没有给经历，先使用允许的虚构设定；真实申请只写确实发生的事。'),
            example('申请校园广播朗读组：经验有限，也能说明准备', '''原创虚构任务：你扮演学生 Song An，给校园广播朗读组负责人 Mr Lewis 写申请。你没有正式广播经历，但上周在班级活动中录制了一段 40 秒的英文通知，听回放后把语速放慢；这让信息更容易听清。你想加入朗读组，愿意按反馈继续练习，能参加本周三午休的试读。还要询问：试读材料由对方提供，还是需要自己准备？不声称英语流利或已经被录用。
可用脚手架：我申请什么 → 坦诚说明经验范围 → 我做过的一次准备及作用 → 可参加的时间 → 需要确认的问题 → 致谢。
简单初稿：I want to join the school radio reading team. I have no broadcasting experience. Last week I recorded a 40-second English announcement for a class activity. I listened to it and slowed down. The message was easier to follow. I can come on Wednesday. Give me a text. Thank you.
读词提示：broadcasting＝广播；announcement＝通知；record＝录制；trial reading＝试读；provide＝提供。''', [
                ('先保住有限但真实的任务事实', '初稿有相关练习，不能把 I have no broadcasting experience 改成 I have much broadcasting experience。任务说没有正式经验，可准确写 I have no formal broadcasting experience yet.。yet 说明到目前为止，不保证之后一定录用。'),
                ('让准备过程看得见', 'Last week, I recorded a 40-second English announcement for a class activity. After listening to it, I slowed down to make the message easier to follow. 保留录制、回听、放慢三个动作；to make... 说明调整语速的目的。再保留任务给出的结果 The slower pace helped make the message clearer.，不扩大成口音完全标准。'),
                ('写意愿与时间，不写无限承诺', 'I would like to join the school radio reading team. 清楚开头；I am willing to keep practising with feedback. 表明愿意按反馈练习。I can attend the trial reading during the lunch break this Wednesday. 明确是周三午休，不是周三全天。'),
                ('把命令改成真正需要的信息请求', 'Give me a text. 要求对方交出材料，没有表达“谁准备”的问题。改为 Will you provide the text, or should I prepare one myself?。也可以更委婉地说 Could you let me know whether you will provide the text or I should prepare one myself?。两种都问清同一件事；长版本并非必用。'),
                ('组段并回查读者能否回复', '把背景与准备放在一起，把试读时间与材料问题放在后面。对方可以据此考虑申请，并直接回复材料要求。Thank you for considering my application. 后不附“我期待被录用”的确定承诺，也不把尚待确认的材料写成已准备完成。'),
            ], '''Dear Mr Lewis,

I would like to join the school radio reading team. I have no formal broadcasting experience yet. Last week, I recorded a 40-second English announcement for a class activity. After listening to it, I slowed down to make the message easier to follow. The slower pace helped make the message clearer. I am willing to keep practising with feedback.

I can attend the trial reading during the lunch break this Wednesday. Will you provide the text, or should I prepare one myself? Thank you for considering my application.

Best regards,
Song An

中文意思：Lewis 先生，您好！我想加入校园广播朗读组。我还没有正式广播经历。上周我为班级活动录制了一段 40 秒的英文通知。听过回放后，我放慢了语速，想让信息更容易听懂；较慢的语速也确实让信息更清楚。我愿意根据反馈继续练习。我能参加本周三午休的试读。试读材料由您提供，还是需要我自己准备？感谢您考虑我的申请。祝好！Song An。''', '没有正式经验时，可以说明相关准备及愿意学习的部分，但不能把“准备过一次”写成“经验丰富”。请求信息时，先用中文说清到底要问什么，再选自己写得稳的问句。'),
        ],
        [
            contrast('I want to join the team.：直接表达意愿，语法成立', 'I would like to join the team.：表达较委婉', '这里比较的是申请语气，不是正确与错误；读者、任务和上下文决定用哪一种。'),
            contrast('I am careful.：提出一个自我评价', 'I checked 12 labels against a list.：给出一件具体做过的事', '证据要与岗位需要相连；列出的经历不自动证明所有能力。'),
            contrast('I can attend on Wednesday.：只给出星期', 'I can attend during the lunch break this Wednesday.：给出具体可用时段', '若任务已规定午休，就保留这个限制；不能为了简洁丢掉关键安排。'),
            contrast('apply for the position：for 后面是申请事项', 'apply to join the team：to 后面是动词 join', '这两种结构都可用；不要把 for 后直接接 join 当作同一写法。'),
        ],
        ['不要把虚构示例当成自己的真实经历，更不要编造获奖、证书、推荐人。', '不要按固定数量凑条件；题目只给一项有用经历，也可以解释清楚。', '不要漏掉培训、试读、值班或需要确认的问题。', '不要把没有正式经验写成没有任何相关准备，也不要反过来夸大准备的范围。', '不要把 I would like to... 当成唯一正确开头，或把长句当成录用与得分保证。'],
        ['先写申请事项，再用相关事实说明适合之处。', '时间写到任务要求的精度，疑问写到读者可以直接回答。', '能逐句解释它帮助收信人判断什么，比背整封模板更有用。'],
        [
            {'text': 'I', 'role': '申请人', 'note': '虚构任务中的 Chen Yu，不代表真实学习者'},
            {'text': 'am available', 'role': '说明当前可用安排', 'note': 'am 与 available 一起表达“我有空参加”，不要漏 am'},
            {'text': 'for the briefing', 'role': '说明可参加什么', 'note': '负责人能看出这是说明会安排，不是正式值班'},
            {'text': 'at 4 p.m. this Thursday.', 'role': '准确时间', 'note': '保留题目提供的星期和钟点，方便安排'},
        ],
    ),

    'WRITE-0010': guide(
        '感谢信不用把一句谢谢说得越来越夸张。让对方认出自己做过的事，再说明那件事怎样帮助了你，感谢就有了内容。先读懂下面两封信里的“帮助 → 变化”，再考虑要不要自己改写。',
        [
            concept('先感谢一件具体的事', 'Thank you for your help. 可以表达感谢；若补上 with the photo folder，读者更容易知道说的是哪次帮助。表示感谢对方做了某事，用 Thank you for helping...，for 后接 -ing 形式，不写 for help me。thanks 较随意，thank you 适用范围更广，不需要把每个 thank you 都替换成长词。'),
            concept('把帮助和影响连起来', '“帮我分类照片”是对方的行动；“现在更容易找到照片”是这次帮助的影响。写出两者，能解释为什么感谢。不能只堆 kind、wonderful，也不能把一次具体帮助夸成解决所有学习困难。'),
            concept('按事情的时间选择句子', '回顾上周的帮助可用 You showed me...；介绍现在的结果可用 I can now...；写接下来的打算可用 I will...。感谢信可以同时出现过去、现在和未来，它们各自承担不同信息，不需要整封统一成过去时。'),
            concept('不用虚拟句也能说清收获', 'Your clear labels helped me find the photos. 已经说明影响。Without your help, I could not have... 属于另一种表达，需要与实际情境相符；它不是“更有诚意”的通行证。没有必要把普通帮助写成“没有你我就完全做不成”。'),
            concept('结尾由任务决定，不新增人情或承诺', '可以再次简短致谢，也可写题目给出的后续计划。不必自动邀请吃饭、赠礼、保证回报，或替自己许下长期合作承诺。朋友可以用 Hi Leo,；写给活动负责人可用 Dear Ms Patel,，简洁也能礼貌。'),
        ],
        [
            example('感谢同学整理照片：写出具体帮助与当前变化', '''原创虚构任务：你扮演学生 Lin，给同学 Leo 写一封简短感谢邮件。上周 Leo 帮你把班级活动照片按日期建立文件夹，并示范用“日期加活动名”命名文件。现在你能更快找到需要的照片，也明白统一命名的用处。你计划在下次班级项目中继续使用这一方法。只说明这些帮助和收获，不声称照片数量或获奖结果。
简单初稿：Hi Leo, Thank you for help me with the photos. You are very kind. You made folders by date last week. You showed me how to name each file with the date and the activity name. I find photos faster now. I know why the same naming method is useful. I will use this method in our next class project. Thanks. Lin.
读词提示：folder＝文件夹；file＝文件；name 作动词是“给……命名”；naming method＝命名方法。''', [
                ('区分要修的语法与可以保留的简单句', 'for help me 应改为 for helping me，这是结构问题。You are very kind. 本身没有错，只是没有说明额外信息；篇幅有限时可以把位置留给实际帮助。I find photos faster now. 已经表达变化，不必硬换成复杂虚拟句。'),
                ('开头定位感谢事项', 'Thank you for helping me organise our class activity photos last week. 一句给出感谢、帮助对象和时间。helping me 后的 organise 可以不带 to；helping me to organise 也成立，本课采用前者，不把另一种判错。'),
                ('保留两项不同的操作', 'You made folders by date and showed me how to name each file with the date and the activity name.。made folders 与 showed me 是 Leo 做的两件事；how to name... 是他示范的内容。不能只剩“帮我整理”，把任务中特定的命名办法丢掉。'),
                ('把当下结果与理解分别写清', 'I can now find the photos I need more quickly. 说明当前使用上的变化。I also understand why using the same naming method is helpful. 说明学到的方法。后一句不是宣称每一种文件都必须同样命名，而是在这次班级照片整理中理解一致性的作用。'),
                ('保留已给的下一步，不额外许诺', 'I will use this method in our next class project. 正好回应任务中的计划。Thanks again for your help. 可以简短结束，不添加“随时替你完成作业”等没有得到题目支持的回报。回查日期分类、命名办法、找得更快、理解用途、下次项目均保留。'),
            ], '''Hi Leo,

Thank you for helping me organise our class activity photos last week. You made folders by date and showed me how to name each file with the date and the activity name.

I can now find the photos I need more quickly. I also understand why using the same naming method is helpful. I will use this method in our next class project. Thanks again for your help.

Best wishes,
Lin

中文意思：Leo，你好！谢谢你上周帮我整理班级活动照片。你按日期建了文件夹，并示范如何用日期加活动名给每个文件命名。现在，我能更快找到需要的照片，也明白统一命名方法为什么有用。我会在下次班级项目中继续用这个办法。再次感谢你的帮助！祝好！Lin。''', '读完后可以先口头指出哪句说帮助、哪句说影响、哪句说计划。若以后自选改写，只替换成新任务确实给出的帮助与结果，不保留不适用的照片经历。'),
            example('感谢手工活动负责人：说清自己学会了哪一步', '''原创虚构任务：你扮演学生 Mei，给手工活动负责人 Ms Patel 写感谢邮件。昨天制作纸书签时，她示范先量纸条再剪，并让你先用废纸试做。按她的方法做后，你的书签边缘更整齐；你理解了准备和试做为什么有用，计划在下次手工活动中继续先量再剪。表达感谢，不夸大为已经熟练掌握所有手工技能。
可用脚手架：谢谢您在什么活动中帮助我 → 您具体示范什么、让我尝试什么 → 我的作品或理解发生什么变化 → 我准备怎样继续用 → 简短致谢。
简单初稿：Dear Ms Patel, Thank you for yesterday. You showed me how to measure the paper before cutting it. You let me practise with scrap paper. My bookmark had neater edges. Preparation is useful. I will measure first next time. Thank you. Best regards, Mei.
读词提示：bookmark＝书签；measure＝测量；scrap paper＝废纸；edge＝边缘；neater＝更整齐。''', [
                ('把 yesterday 补成读者能认出的事', 'Thank you for your help with my paper bookmark yesterday. 比 Thank you for yesterday 更具体，仍是简单词语。后者在双方已知道事件时并非错误，这里为了完整传达任务而把活动点明。'),
                ('按示范顺序写两种帮助', 'You showed me how to measure the strip of paper before cutting it and let me try with scrap paper first.。before cutting it 保留先量后剪，first 保留先试做；不能改成剪好后再量。showed 与 let 的动作主体都是 Ms Patel。'),
                ('把结果归到这一次作品', 'After following your steps, I made a bookmark with neater edges. 中 following 的人和主句 I 一致。说的是这次书签的边缘更整齐，不是“我从此不会剪错”。也可写 I followed your steps, and my bookmark had neater edges.，用两部分完整陈述表达同样内容。'),
                ('说明理解，再写范围有限的计划', 'I now understand why preparing carefully and trying first are useful. 说清理解了什么，而非笼统的 I learned a lot。I will measure before cutting in our next craft activity. 只承诺题目给出的下次活动做法，不把计划扩大成每天练习手工。'),
                ('选合适的结尾，检查请求有没有被凭空加入', 'Thank you for taking the time to show me. 感谢对方花时间示范。给活动负责人用 Dear Ms Patel, 与 Best regards, 合适；不需要添加“请再安排一次免费课”等新的要求，也不需要用昂贵礼物表达感谢。'),
            ], '''Dear Ms Patel,

Thank you for your help with my paper bookmark yesterday. You showed me how to measure the strip of paper before cutting it and let me try with scrap paper first. After following your steps, I made a bookmark with neater edges.

I now understand why preparing carefully and trying first are useful. I will measure before cutting in our next craft activity. Thank you for taking the time to show me.

Best regards,
Mei

中文意思：Patel 女士，您好！谢谢您昨天帮我制作纸书签。您示范了如何先量纸条再剪，还让我先用废纸试做。按照您的步骤，我做出了边缘更整齐的书签。我现在明白了认真准备和先试做为什么有用。下次手工活动中，我会先量再剪。感谢您花时间给我示范。祝好！Mei。''', '描述收获时，区分“这一次作品变好了”“我理解了方法”“下一次打算使用”三个层次。每一句可以有自己的时间，不为了时态一致而改变事实。'),
        ],
        [
            contrast('Thank you for helping me.：for 后接 -ing', 'Thank you for your help.：for 后接名词短语', '两种都对；不要混成 Thank you for help me。'),
            contrast('You showed me the steps yesterday.：过去的帮助', 'I can now follow the steps.：现在的能力', '感谢信可以跨越时间；先确定每句话所说的是哪一层信息。'),
            contrast('Your method helped me find the photos.：直接说明帮助', 'Without you, I could never do anything.：远远扩大依赖程度', '具体感谢不需要极端假设；问题是内容失真，不是虚拟语气本身不能用。'),
            contrast('Thank you very much.：本身可以礼貌致谢', 'Thank you for showing me how to measure the paper.：点明帮助', '在任务要求写明事由时要补足事由，不能把第一句在所有场合都判为低质量。'),
        ],
        ['不要写 for help me、for showed me；表达已做的帮助可以用 for helping/showing。', '不要把 grateful 等词或虚拟句当成感谢更真诚的证据；先说明具体事情。', '不要虚构获奖、分数提高、对方牺牲个人安排等结果或代价。', '不要把对方做的事写成自己做的，也不要把打算写成已经实现。', '不要自动附带回报、赠礼或邀请；结尾完成题目要求即可。'],
        ['先认出帮助，再解释它带来的实际变化。', '语气亲疏照顾读者，句子长短服务内容。', '感谢可以很简单；具体、准确和适度让读者明白为什么被感谢。'],
        [
            {'text': 'Thank you', 'role': '直接致谢', 'note': '常见且可用的表达，不必先换成长词'},
            {'text': 'for helping me organise', 'role': '说明感谢的行为', 'note': 'for 后用 helping；help 后的 organise 在这里用原形'},
            {'text': 'our class activity photos', 'role': '帮助涉及的对象', 'note': '让对方认出是哪项工作'},
            {'text': 'last week.', 'role': '事件时间', 'note': '说明帮助发生于上周，其他句子仍可写现在结果和未来计划'},
        ],
    ),

    'WRITE-0035': guide(
        '道歉信首先要让对方知道：你明白哪里出了问题，也准备怎样处理。原因说清即可，补救要能执行。下面分别示范“已经造成的不便”和“提前说明不能赴约”，先看事实和安排怎样保留下来。',
        [
            concept('点明道歉事项，不让对方猜', 'I am sorry I sent you the wrong room number. 用完整句说明过失；I apologise for sending you the wrong room number. 用 for + -ing 说明事项。sorry 是形容词，完整陈述用 I am sorry；apologise 是动词，用 I apologise，不写 I am apologise。apologize 也是正确拼写，本课采用 apologise。'),
            concept('解释是交代经过，不是取消责任', '“我复制了旧便条，没核对新安排”能解释错误如何发生。不能凭空说“都是别人没提醒我”。把承认问题和简短原因放在前面，再转向对方关心的补救；重复 sorry 不会自动补足这些内容。'),
            concept('已经发生和还未发生要分清', 'I missed the meeting. 是已经错过；I cannot attend tomorrow’s meeting. 是提前说明明天不能来。不能为了套用过去时范文，把尚未发生的会议写成已缺席；也不能把已经造成的等待说成可能会等待。'),
            concept('补救写行动、时间，必要时写地点', 'I will send the corrected plan by 5 p.m. today. 说明做什么和最迟何时做。若涉及对方安排，再问 Would 4 p.m. tomorrow in Room 206 work for you?，不能把建议的新时间写成双方已确定。只有任务确实给出的补救才能承诺。'),
            concept('道歉不要求对方立即原谅', 'I hope you can forgive me. 可以用于合适情境，但不是每封道歉信的必备语法项。日常安排失误中，清楚承担责任、提出补救、征求方便，通常比催促“请马上原谅”更照顾对方。若任务明确要求请求谅解，再用合适程度表达。'),
        ],
        [
            example('发错讨论室号码：承认已造成的等待并确认新安排', '''原创虚构任务：你扮演学生 Tao，给同学 Ben 写道歉邮件。今天你把小组讨论室号码发成 204，正确的是 206；你复制了旧便条，没有核对更新，因此 Ben 在错误房间等了十分钟。你会最迟在今天下午五点发出更正后的计划，提出明天下午四点在 206 室重新讨论，并询问是否方便；若不方便，请 Ben 建议另一时间。不要称新时间已经约定。
简单初稿：Hi Ben, I am apologise for the room number. I copied an old note. You waited ten minutes in Room 204. We will meet tomorrow at four in Room 206. I will send the plan today. Sorry. Tao.
读词提示：corrected plan＝更正后的计划；check the update＝核对更新；work for you＝对你而言方便、合适。''', [
                ('先补齐道歉所指的事实', 'I am apologise 混用了 I am sorry 与 I apologise 两种结构；sorry 是形容词，apologise 是动词，am 不能这样直接接动词原形 apologise。改成 I am sorry I sent you the wrong room number for our discussion today. I wrote 204 instead of 206.，明确错发什么、正确是什么、发生在今天。这里 I apologise for sending... 也成立。'),
                ('说明原因并承担自己该做的核对', 'I copied an old note and did not check the update. 交代经过。I am sorry this left you waiting for ten minutes. 承认已经造成的十分钟等待，不写 if you had to wait，使已知事实变得不确定。'),
                ('把“今天发”改到题目要求的精度', 'I will send you the corrected plan by 5 p.m. today.。corrected 表示发更正后的版本；by 5 p.m. 在这里是最迟五点。题目已经把期限说明为包含五点，不随意改成严格早于五点的 before 5 p.m.。'),
                ('将擅自决定改为可回答的建议', 'We will meet tomorrow at four... 把建议变成既定安排。改成 Would 4 p.m. tomorrow in Room 206 work for you? If not, please suggest another time.，保留明天四点、206 室，也给对方调整空间。work for you 在此说安排合适，不是为对方工作。'),
                ('检查补救是否由自己承担', '发更正计划是 Tao 的承诺；是否接受新时间由 Ben 决定。最终用 Sorry again for the confusion. 收尾，不让对方承担自己核对出错的责任，也不新增请客或替做任务等补偿。'),
            ], '''Hi Ben,

I am sorry I sent you the wrong room number for our discussion today. I wrote 204 instead of 206. I copied an old note and did not check the update. I am sorry this left you waiting for ten minutes.

I will send you the corrected plan by 5 p.m. today. Would 4 p.m. tomorrow in Room 206 work for you? If not, please suggest another time. Sorry again for the confusion.

Best wishes,
Tao

中文意思：Ben，你好！今天的小组讨论，我错把 206 室发成了 204 室，很抱歉。我复制了旧便条，没有核对更新，让你等了十分钟，对此我很抱歉。我会最迟在今天下午五点把更正后的计划发给你。明天下午四点在 206 室讨论，你方便吗？如果不方便，请建议另一时间。再次为这次混乱道歉。祝好！Tao。''', '改别的道歉信时，分别标出“已发生的影响”“我能执行的补救”“等对方确认的建议”。这三类信息不要互相替换；礼貌也不能把明确期限或责任变模糊。'),
            example('提前说明不能参加讨论：保留补救与征求方便', '''原创虚构任务：你扮演学生 Jia，给海报小组负责人 Ms White 写邮件。你原定明天下午三点参加海报讨论，今天才被安排在同一时间补做必须完成的实验，所以无法参加。你会最迟在明天中午把自己的海报草稿发给她；提出改在周三十二点半于美术教室门口见面讨论，请她确认是否方便，若不方便则建议另一时间。这里“明天”是周二，不要把尚未发生的讨论写成已错过。所有安排均为虚构。
简单初稿：Dear Ms White, I am sorry I missed the poster discussion tomorrow. Today I was told to make up a required lab session at the same time. I will send my draft. We meet at 12:30 on Wednesday outside the art room. Please understand me. Jia.
读词提示：make up a lab session＝补做一次实验课；required＝必须完成的；draft＝草稿；outside the art room＝美术教室门口。''', [
                ('先修时间，不先换更长的致歉词', 'tomorrow 的讨论尚未发生，I missed... 会把时间写错。改成 I am sorry that I cannot attend the poster discussion at 3 p.m. tomorrow.，直接交代不能参加哪次讨论。这是提前告知，不是编造一次已经发生的迟到。'),
                ('简短解释为什么现在才告知', 'Today I was told to make up a required lab session at the same time. 保留今天才获知、必须补做实验、时间冲突三个事实。无需添加生病、交通事故或其他没有给出的理由；也不用把安排实验的人写成应受责备者。'),
                ('让未能到场后的补救可执行', 'I will send you my poster draft by noon tomorrow. 把发什么、给谁、最迟何时发完整写出。用 my poster draft 说明自己的草稿，不能承诺替整个小组完成全部海报。'),
                ('把改约写成提议，并容许拒绝', 'Could we discuss it at 12:30 p.m. on Wednesday outside the art room? 中 it 指刚提到的海报草稿。Please let me know if this is convenient, or suggest another time. 询问对方方便与否，没有将新时间写成既定事实。'),
                ('删除无助于安排的催促，保留适度致歉', 'Please understand me. 语法可成立，但没有帮助对方安排讨论，语境中还可能像要求对方接受解释。结尾采用 I apologise for the change of plan.，再次点明造成安排变化。最终仍明确明天周二三点冲突、明天中午交草稿、周三十二点半改约提议。'),
            ], '''Dear Ms White,

I am sorry that I cannot attend the poster discussion at 3 p.m. tomorrow. Today I was told to make up a required lab session at the same time.

I will send you my poster draft by noon tomorrow. Could we discuss it at 12:30 p.m. on Wednesday outside the art room? Please let me know if this is convenient, or suggest another time. I apologise for the change of plan.

Best regards,
Jia

中文意思：White 女士，您好！很抱歉，我无法参加明天下午三点的海报讨论。今天我被通知需要在同一时间补做必须完成的实验课。我会最迟在明天中午把自己的海报草稿发给您。我们可以改在周三中午十二点半，在美术教室门口讨论草稿吗？请告诉我您是否方便，或者建议另一时间。很抱歉安排发生了变化。祝好！Jia。''', '写之前先在纸上标“现在、明天、提议的新时间”，再检查每个动词是否对应事实。语气委婉只是表达方式，不能掩盖无法到场、补救期限和待确认的安排。'),
        ],
        [
            contrast('I am sorry for the mistake.：sorry 是形容词', 'I apologise for the mistake.：apologise 是动词', '两个结构都可用；不要混成 I am apologise。'),
            contrast('I missed the discussion.：讨论已发生，我没参加', 'I cannot attend tomorrow’s discussion.：提前说明不能参加', '根据事件时间选表达，不把道歉文体统一套成过去时。'),
            contrast('We will meet at four tomorrow.：陈述已定安排', 'Would four tomorrow work for you?：征求对方方便', '若题目要求提议并确认，问句保留对方选择权。'),
            contrast('I will send it by 5 p.m.：最迟五点发', 'I will send it before 5 p.m.：严格说在五点之前发', '按题目给定的期限含义选择；两者不宜在精确任务中随意替换。'),
        ],
        ['不要只连续写 sorry，却让对方不知道为哪件事道歉。', '不要补造原因、推给别人，或把确定发生的不便改成含糊的假设。', '不要将“可以这样补救吗”擅自写成“已经这样定了”。', '不要承诺超出题目或自己能力范围的赔偿、时间和额外工作。', '不要把请求原谅当成每封道歉信必填项；是否需要、怎样表达要看任务和关系。'],
        ['道歉说准事实，解释保持简短，补救给出可执行安排。', '先看影响是否已发生，再看新安排是否已确认。', '读者读完应该知道你会做什么，以及需要他确认什么。'],
        [
            {'text': 'I', 'role': '补救行动的承担者', 'note': '写信人自己负责发出更正计划'},
            {'text': 'will send', 'role': '未来行动与承诺', 'note': '还没发送，不能写成已经发了'},
            {'text': 'you the corrected plan', 'role': '接收者和所发内容', 'note': 'you 是 Ben；发的是更正后的计划'},
            {'text': 'by 5 p.m. today.', 'role': '明确截止时间', 'note': '本任务定义为今天五点或更早，不丢掉 today'},
        ],
    ),

    'WRITE-0037': guide(
        '活动介绍的目标是让没看到安排的人也能懂：是什么活动、怎样进行、与自己有什么关系。先把信息写全，再考虑怎样组织。下面一篇介绍尚未举行的活动，一篇介绍已经结束的活动；读者需要的信息不同，句子也会跟着变。',
        [
            concept('先看载体与读者，再套句子', '校园英文网站的活动介绍面向一群读者，通常用标题和正文，不必加 Dear... 与私人落款。写给朋友的介绍邮件则可以保留邮件格式。不要因为都涉及活动，就把介绍一律写成邀请某人的信。'),
            concept('用任务信息回答读者的问题', '常见问题是活动是什么、何时何地、做什么、怎样参加、为什么值得了解。每一项是否需要、需要多少细节都由题目决定。只有一项主要活动也可以完整，不存在为了文体合格必须加两项节目的规则。'),
            concept('清楚区分可选择与必须准备', 'You can sketch a window. 说明一种允许的活动；Please bring a pencil. 是携带要求。若必须带铅笔，不能润色成 You may bring a pencil if you like，把要求改成选择。报名时间、地点与方式也属于内容，不能为了写意义而删掉。'),
            concept('时间由信息决定，不由文体一刀切', '介绍未来安排可用 We will hold...；时间表也可用 The walk starts at 4 p.m.，现在形式同样能指预定未来事件。介绍过去活动时，举行、参与、比较等事件用过去形式。每周固定活动还可用一般现在时，不必看见“活动介绍”就强行都用 will。'),
            concept('意义要解释机制，结果要有根据', '“通过向同伴描述看到的形状，练习把观察说清楚”说明活动如何可能有帮助；“两组比较了不同路线”是任务给出的已发生行为。没有调查或结果就不写活动让所有人能力大幅提高。目的、可能作用和已发生结果应当分开。'),
            concept('把准备动作留在读者容易找到的位置', '先交代主题和安排，中间介绍活动方式，最后写携带物与报名，常常便于阅读；这是一种可用顺序，不是必须三段。若题目只介绍过去活动，不要擅自补上下一届报名或新的参与承诺。'),
        ],
        [
            example('介绍校园形状观察活动：保留准确安排和必需物品', '''原创虚构任务：为校园英文网站写一篇有英文标题的活动介绍，面向想参加的同学。学校将于本周三下午四点到四点四十分组织 Shape Walk，集合点是学校花园东门。参加者两人一组，在校园里观察窗户和小路的形状，画出一处看到的形状，再用简单英语向搭档描述。活动让大家通过观察和描述练习表达。参加者必须自带铅笔，并最迟在本周一下午四点把名字写在学校办公室门上的报名表中。纸由组织者提供。不增加奖品、费用或人数限制。
简单初稿：Shape Walk. Our school will have a Shape Walk on Wednesday. It is at the east gate of the school garden. We look at windows and paths in pairs. We draw a shape and describe it in simple English to a partner. It is useful. You can bring a pencil if you want. Write your name on the list.
读词提示：shape＝形状；path＝小路；in pairs＝两人一组；organisers＝组织者；sign-up sheet＝报名表。''', [
                ('先把活动与集合点区别开', '集合在花园东门，不等于所有观察都只在门口。开头写 Our school will hold a Shape Walk from 4 to 4:40 p.m. this Wednesday.，再写 We will meet at the east gate of the school garden.，分别说明组织者、时段和集合位置，避免含混的 It is at...。'),
                ('按参加者真正会做的顺序写', 'In pairs, you will look at the shapes of windows and paths around the school. Then you will draw one shape and describe it to your partner in simple English. 按观察、画一处、向搭档描述推进。one shape 是此任务的具体要求，不是活动介绍通用的数量规定。'),
                ('用活动内容解释用途', 'This gives you a chance to practise explaining what you notice. 把意义连到“观察后表达”，不写保证提高考试分数。这里现在时说明这种安排的用途，未来时说明具体参加步骤，两者并不冲突。'),
                ('修正必需物品被写成可选的问题', '任务要求自带铅笔，因此写 Please bring a pencil.。Organisers will provide the paper. 保留纸张由组织者提供，不能加成要求学生也自带纸。原初稿 if you want 改变了要求，需删除。'),
                ('补齐报名方式、地点和截止点', 'To join, write your name on the sign-up sheet on the school office door by 4 p.m. this Monday.。不是发邮件报名，也不是到办公室口头报名；by 保留题目“最迟四点”的期限。周一报名、周三活动，不要因英文段落次序而把它们误换。'),
                ('按读者决策顺序回查', '读者能知道何时参加、在哪集合、会做什么、是否适合、带什么以及怎样报名。用标题 Shape Walk 点明活动即可，不需要私人信称呼，也不需要虚构“这是全校最好的活动”。'),
            ], '''Shape Walk

Our school will hold a Shape Walk from 4 to 4:40 p.m. this Wednesday. We will meet at the east gate of the school garden. In pairs, you will look at the shapes of windows and paths around the school. Then you will draw one shape and describe it to your partner in simple English. This gives you a chance to practise explaining what you notice.

Please bring a pencil. Organisers will provide the paper. To join, write your name on the sign-up sheet on the school office door by 4 p.m. this Monday.

中文意思：形状观察活动。学校将于本周三下午四点到四点四十分组织 Shape Walk。我们会在学校花园东门集合。大家两人一组，观察校园内窗户和小路的形状，然后画出一处形状，用简单英语向搭档描述。这给大家一个练习把观察说清楚的机会。请自带铅笔，纸张由组织者提供。要参加，请最迟在本周一下午四点把姓名写在学校办公室门上的报名表中。''', '换一个活动时，先用自己的话复述参加流程，并把“允许做”“必须做”“已提供”分别圈出。介绍可以有吸引力，但不能通过改动时间、物品要求或报名方式来变得好看。'),
            example('介绍已结束的地图挑战：过程与观察到的交流分开说', '''原创虚构任务：为班级英文简报写一篇有英文标题的短文，向没参加的同学介绍你们班上周二组织的 Map Challenge。活动中午十二点半到一点在 202 室举行；同学两人一组看校园地图，选择从学校大门到音乐教室的路线，志愿者请各组说明选择理由。讨论中有两组选择了不同路线，并比较了各自的理由。说明活动怎样给方向词提供实际用途；不要声称所有同学都掌握了问路，也不要发布下一次活动安排。
简单初稿：Map Challenge. We will hold a Map Challenge in Room 202 last Tuesday. It was from 12:30 to 1 p.m. Students worked in pairs. They chose a route from the school gate to the music room on a school map. Volunteers asked them to explain their choices. Two pairs chose different routes. They compared their reasons. Everyone became good at directions.
读词提示：route＝路线；direction words＝方向词；choice＝选择；compare reasons＝比较理由。''', [
                ('开头把过去事件写准确', 'will hold 与 last Tuesday 的已结束时间不一致。改成 Our class held a Map Challenge in Room 202 from 12:30 to 1 p.m. last Tuesday.。也可用 A Map Challenge took place...，并不是被动句才适合活动介绍。'),
                ('说明读者看不到的活动操作', 'Working in pairs, students used a school map to choose a route from the school gate to the music room. 中 working 的人是 students，to choose 说明用地图做什么。若不想用分词，Students worked in pairs and used a school map to choose... 也完全可用。'),
                ('保留志愿者的提问与两组的比较', 'Volunteers asked each pair to explain its choice. 中 asked...to... 说明要求各组做什么。Two pairs chose different routes and compared their reasons. 是任务明确给出的观察，two pairs 不等于全部参加者，也不等于只有两组参加。'),
                ('将无根据的结果改成有内容的作用说明', 'Everyone became good at directions. 从一次活动推到所有人都熟练，题目没有支持。改成 The task gave students a practical reason to use direction words: they needed to describe a route and explain a choice.，说明方向词在任务中做了什么工作，不宣称已测量出学习效果。'),
                ('回查范围与格式', '保留活动名称、过去时间和时段、202 室、两人一组、学校地图、起终点、志愿者提问、两组比较理由。标题与正文适合简报；没有加入 Dear...、未来报名、未提供的参加人数或比赛成绩。'),
            ], '''Our Map Challenge

Our class held a Map Challenge in Room 202 from 12:30 to 1 p.m. last Tuesday. Working in pairs, students used a school map to choose a route from the school gate to the music room. Volunteers asked each pair to explain its choice. Two pairs chose different routes and compared their reasons.

The task gave students a practical reason to use direction words: they needed to describe a route and explain a choice.

中文意思：我们的地图挑战。上周二中午十二点半到一点，我们班在 202 室举行了 Map Challenge。同学两人一组，使用校园地图选择从学校大门到音乐教室的路线。志愿者请每组解释选择。有两组选择了不同路线，并比较了各自的理由。活动让方向词有了实际用途：同学需要描述路线并说明自己的选择。''', '介绍过去活动时，先列出真正发生的动作，再说明这些动作怎样服务活动目的。活动“提供了练习机会”和“每个人已经掌握了技能”不是同一结论，后者需要另外的证据。'),
        ],
        [
            contrast('Please bring a pencil.：携带要求', 'You may bring a pencil if you like.：自愿选择', '语气变轻会改变义务；不能把题目中的必需物品改成可选。'),
            contrast('The walk starts at four on Wednesday.：按日程说未来安排', 'The walk started at four last Wednesday.：叙述过去事件', '一般现在时也能表示已安排的未来；时间范围和语境共同决定形式。'),
            contrast('Two pairs compared their routes.：题目给出的观察', 'All students mastered directions.：扩大到所有人掌握技能', '不能从局部参与行为推出全体学习结果。'),
            contrast('标题＋介绍正文：适合校园网站或简报', '称呼＋正文＋落款：适合给特定收信人的邮件', '文体格式来自题目要求和载体，不是“写活动”就必须邀请某个人。'),
        ],
        ['不要规定每次都写两项活动；先完成题目真正给出的内容。', '不要把集合地点写成整个活动唯一地点，或把报名截止时间当作活动时间。', '不要把必须携带、必须报名等要求改成随意选择。', '不要凭空增加奖品、费用、人数、报名链接或下一次活动。', '不要将活动目的或可能帮助写成已经得到证实的普遍成效。'],
        ['先为读者回答具体问题，再解释活动如何有意义。', '时间、地点、准备与报名均按原任务保留，复杂句不是目标。', '介绍未来安排与回顾过去活动可以采用不同组织，格式服从载体。'],
        [
            {'text': 'To join,', 'role': '说明行动目的', 'note': '以下步骤告诉有意参加的人怎样报名'},
            {'text': 'write your name', 'role': '读者要做的动作', 'note': '祈使句可省略主语 you；write 用原形'},
            {'text': 'on the sign-up sheet on the school office door', 'role': '报名载体与位置', 'note': '写在办公室门上的表里，不是发邮件'},
            {'text': 'by 4 p.m. this Monday.', 'role': '报名期限', 'note': '最迟周一四点；和周三活动开始时间分开核对'},
        ],
    ),
}


PRACTICAL_WRITING_SOURCES = [
    {
        'title': 'British Council LearnEnglish · An email cover letter',
        'url': 'https://learnenglish.britishcouncil.org/skills/writing/a2-writing/email-cover-letter',
        'scope': 'WRITE-0009：申请邮件点明事项、说明相关经验与技能、礼貌结束的基本用途；不把求职示例中的简历附件或招聘要求强加给校园任务。示例场景、经历和正文均原创。',
    },
    {
        'title': 'Cambridge Dictionary · apply',
        'url': 'https://dictionary.cambridge.org/us/dictionary/english/apply?topic=applying-for-a-job',
        'scope': 'WRITE-0009：apply for + 申请事项与 apply + to-infinitive 的用法；不支持固定条件数量或录用承诺。',
    },
    {
        'title': 'British Council LearnEnglish · A thank-you message',
        'url': 'https://learnenglish.britishcouncil.org/free-resources/writing/b1/thank-you-message',
        'scope': 'WRITE-0010：感谢信息说明具体帮助与积极影响、按关系选择语气；未来计划只在本课虚构任务明确提供时写入，不把原页的反事实句列为必用句型。',
    },
    {
        'title': 'Cambridge English Grammar Today · Please and thank you',
        'url': 'https://dictionary.cambridge.org/grammar/british-grammar/thank-thanks',
        'scope': 'WRITE-0009、WRITE-0010、WRITE-0037：thank you/thanks for + 名词或 -ing；thanks 较随意；please 可用于礼貌祈使请求。参考只支持语言用法，不支持评分、真实经历或物品要求的变更。',
    },
    {
        'title': "Oxford Advanced Learner's Dictionary · apologize",
        'url': 'https://www.oxfordlearnersdictionaries.com/definition/english/apologize',
        'scope': 'WRITE-0035：apologise/apologize 的拼写、动词性质及 for + 道歉事项/-ing 搭配；道歉与补救情节均为原创虚构，不把请求原谅视为普遍硬性要求。',
    },
    {
        'title': 'Cambridge English Grammar Today · Help somebody (to) do',
        'url': 'https://dictionary.cambridge.org/us/grammar/british-grammar/help-somebody-to-do',
        'scope': 'WRITE-0010：help somebody 后的不定式可以带 to，也可以不带 to；本课 helping me organise 与 helping me to organise 均可用。',
    },
    {
        'title': 'Cambridge English Grammar Today · Before',
        'url': 'https://dictionary.cambridge.org/uk/grammar/british-grammar/before',
        'scope': 'WRITE-0035、WRITE-0037：Before, by, till, until 小节支持 before 表早于、by 表最迟的期限区别；所有本课截止时间均在虚构任务和译文中明确为“最迟”。',
    },
    {
        'title': 'British Council LearnEnglish · Requests, offers and invitations',
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/requests-offers-invitations',
        'scope': 'WRITE-0009、WRITE-0035：can/will/could/would 等请求、提议形式与语气选择；委婉形式不意味着较直接的正确句子在语法上错误。',
    },
    {
        'title': 'British Council LearnEnglish · Talking about the future',
        'url': 'https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/talking-about-future',
        'scope': 'WRITE-0035、WRITE-0037：will 可表达承诺，一般现在时可描述已安排的未来日程；不按活动文体强制所有句子使用同一时态。',
    },
]
