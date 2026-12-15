from .common import mcq, material
MATERIALS=[]
def add(mid,title,body,rows):
    qs=[]
    for i,(kid,answer,distractors,why) in enumerate(rows,1):
        qs.append(mcq(f'{mid}-Q{i:02}',kid,f'第 {i} 空：选择最符合全文语境的一项。',[answer]+distractors.split('|'),answer,why,mid))
    MATERIALS.append(material(mid,title,'cloze',body,list(dict.fromkeys(q['knowledge_id'] for q in qs)),qs,estimated_minutes=20,instructions='第一遍不看选项，写一句话概括事件；第二遍完成15空；最后回填通读。每个空都必须利用文中线索，不靠“积极词一定正确”等捷径。'))
add('CC-01','The Empty Chair', '''When our teacher asked for volunteers to run the school reading club, I immediately [1] my hand. I loved books, and I [2] that everyone else would enjoy discussing them too.

At the first meeting, I placed twelve chairs in a circle. Only three students [3]. Trying to hide my disappointment, I began a long speech about my favourite novel. The others listened [4], but hardly spoke. When the hour ended, I wondered whether the club had any [5].

The next day, one of the students, Nina, stopped me. “I liked being there,” she said, “but I hadn't [6] your book.” Her words made me realise that I had planned the meeting around my own [7], not theirs.

For the second meeting, I asked each person to bring a short passage that [8] to them. It could be a poem, a comic or even a message from a friend. I also left time for people to explain their [9]. This time, the conversation continued after the bell.

Our group grew [10], not suddenly. Some weeks there were still empty chairs. Instead of treating them as a sign of [11], I began to notice the students who returned. They were [12] to hear what others had brought. By the end of the term, the club had become less of a performance and more of an [13]. I still prepared carefully, but I no longer tried to [14] every minute. The empty chair beside me had taught me to leave [15] for someone else's voice.''',[
('CLOZE-0008','raised','washed|hid|examined','志愿报名 raise one’s hand；不是因为 raise 总比 rise 正确，而是 hand 作宾语且表示举手。'),
('CLOZE-0001','assumed','proved|denied|forgot','前文热爱读书导致未经验证的假设；后文少人出席和交流沉默推翻预期，不能用 proved。'),
('CLOZE-0008','arrived','escaped|graduated|competed','椅子12张但只有3人来，Only 与失望形成因果。'),
('CLOZE-0007','politely','violently|carelessly|noisily','listened ... but hardly spoke：有礼貌听却未参与，与长篇独讲的情境一致。'),
('CLOZE-0001','future','furniture|secret|price','担心俱乐部能否继续，have a future；不是问家具或价格。'),
('CLOZE-0002','read','sold|printed|lost','围绕一本小说讨论，对方未读过，解释了为何沉默。'),
('CLOZE-0003','interests','injuries|addresses|mistakes','my favourite novel 与自我偏好呼应；not theirs 对照成员兴趣。'),
('CLOZE-0009','mattered','belonged|returned|happened','a passage that mattered to them 表示有个人意义；belonged to 仅所有权，不能解释后面的分享理由。'),
('CLOZE-0005','choices','illnesses|salaries|absences','每人带一段自己选的材料，接着解释选择理由；不是缺席或工资。'),
('CLOZE-0006','gradually','instantly|secretly|accidentally','not suddenly 明确对比，选逐渐。'),
('CLOZE-0007','failure','wealth|danger|honesty','空椅子最初引发失望，现在不把空位等同失败。'),
('CLOZE-0003','eager','afraid|unable|unlikely','成员回来且谈话延续，支持 eager to hear；无害怕或不能的证据。'),
('CLOZE-0006','exchange','argument|examination|advertisement','less performance / more exchange：由单向表演转向交流；argument 非文中冲突。'),
('CLOZE-0008','control','waste|remember|count','原先长篇演讲控制全程，现在放手；不再 waste 与准备仔细无因果关系。'),
('CLOZE-0009','room','tickets|money|warnings','leave room for 比喻为他人声音留空间；与empty chair意象闭合。')])
add('CC-02','Repair Before Replacement', '''The first time I brought my broken desk lamp to the repair café, I expected someone to fix it while I [1]. Instead, a volunteer named Amir pulled up a second chair. “Let's look at it [2],” he said.

I explained that the lamp had stopped working the night before. I had already searched online for a [3]. Amir asked what I had checked. “Nothing,” I admitted. To me, a broken object was simply [4].

Before touching the lamp, Amir [5] it from the power supply. He then showed me a loose connection in the switch. The repair itself took only a few minutes, but he moved [6], explaining each step. When he invited me to tighten a small screw, I hesitated. I was afraid of making the problem [7]. He let me practise on a spare part first.

When the light finally came on, I felt more than [8]. The lamp had not become new, yet it was no longer a mysterious box that only an expert could [9]. Amir reminded me that some repairs required trained professionals. Confidence did not mean ignoring [10].

A month later, I returned to the café with no broken object. I wanted to [11]. I could not repair complex equipment, so I welcomed visitors and recorded their [12]. Sometimes an item could not be saved. Even then, volunteers explained [13] and discussed safe disposal. What I valued most was not a promise that everything could be fixed, but a habit of asking questions before [14] things away. The lamp still stands on my desk, a small [15] of that change.''',[
('CLOZE-0008','waited','competed|shouted|travelled','预期让别人修自己等，下文反转为共同参与。'),
('CLOZE-0006','together','outside|elsewhere|tomorrow','第二把椅子和 Let’s 显示协作，不是让顾客离开。'),
('CLOZE-0003','replacement','recipe|reward|record','灯坏了已经搜替代品，后面扔掉旧物与此呼应。'),
('CLOZE-0001','useless','fashionable|expensive|perfect','没检查便认为坏物无用；不是已查明不能修。'),
('CLOZE-0008','disconnected','borrowed|protected|separated','disconnect it from power supply 是断电；separate 未准确表达电气断开。'),
('CLOZE-0006','slowly','randomly|silently|angrily','repair only few minutes, but explaining each step：刻意慢下来教学；silently 与 explaining 冲突。'),
('CLOZE-0009','worse','popular|visible|simple','make the problem worse，害怕越修越坏解释犹豫。'),
('CLOZE-0007','relief','hunger|envy|fear','灯重新亮，首先是松口气，more than 引出新增的理解与信心。'),
('CLOZE-0008','understand','deliver|photograph|purchase','mysterious box 与 understand 对应；不是购买资格。'),
('CLOZE-0004','safety','success|kindness|interest','强调专业维修边界，不应把信心等于忽略安全。'),
('CLOZE-0008','help','complain|hide|leave','没有坏物仍返回，后文接待来访者，说明想帮忙。'),
('CLOZE-0003','requests','holidays|meals|dreams','欢迎来访者并记录其维修请求，符合志愿接待职责。'),
('CLOZE-0005','why','where|when|who','item could not be saved，解释为什么不能修，并讨论处理方式。'),
('CLOZE-0009','throwing','giving|putting|taking','throw things away 丢弃，呼应最初直接买替代品；give away是赠送。'),
('CLOZE-0001','reminder','prediction|obstacle|excuse','台灯提醒自己的态度改变，贯穿始终的物象。')])
add('CC-03','The Last Page', '''Our history project was due on Friday. By Thursday afternoon, our group had finished the interviews, selected the photographs and written the report. Only the final page remained [1]. It was supposed to list the people who had helped us.

“We can do that later,” I said, [2] to spend more time on the cover. My partner Jo disagreed. She opened our notebook and began checking every name. I thought she was being unnecessarily [3].

Then we noticed a problem. An elderly neighbour had lent us several photographs, but we had written his surname in two different [4]. Neither of us was sure which was correct. A quick guess would have been [5], especially so close to the deadline. Jo suggested calling him instead.

At first, he sounded surprised. When we explained, he laughed and gave us the correct [6]. Before hanging up, he told us that one photograph had been taken by his late wife. We had [7] assumed that he was the photographer. This extra detail changed the caption we had planned to [8].

We submitted the report on time. The cover was simpler than I had imagined, but the final page was [9]. During the presentation, I thanked our neighbour and mentioned his wife's [10]. Afterwards, Jo asked whether I still thought the phone call had been a waste of time. I shook my head.

The project had begun as an exercise in collecting [11]. It ended by teaching me that information came from [12], not just pages. Checking a name was a way of showing [13]. Since then, whenever I finish a piece of work, I look beyond what I have [14] and ask who made it possible. Sometimes the last page deserves as much [15] as the first.''',[
('CLOZE-0002','unfinished','unreadable|missing|torn','Only final page remained 与finished前面事项对照，指未完成而非撕毁。'),
('CLOZE-0008','hoping','refusing|forgetting|failing','想花时间在封面所以推迟致谢，hoping to因果明确。'),
('CLOZE-0007','careful','cheerful|generous|confused','逐个核名被我认为过于仔细，下文证明仔细必要。'),
('CLOZE-0003','ways','languages|colours|sizes','姓氏两种写法哪种正确；未说两种语言或字体。'),
('CLOZE-0006','easy','accurate|impossible|honest','deadline前猜最省事；不能保证 accurate，形成选择的诱惑。'),
('CLOZE-0002','spelling','address|age|price','呼应 surname written two ways，要的是正确拼写。'),
('CLOZE-0004','wrongly','wisely|fairly|deliberately','照片由妻子拍却以为丈夫拍，错误假设。'),
('CLOZE-0008','use','reject|hide|erase','新信息改变原计划使用的说明文字。'),
('CLOZE-0006','accurate','colourful|shorter|empty','封面简单but致谢准确，是努力重点改变后的结果。'),
('CLOZE-0003','contribution','schedule|journey|advice','妻子拍照为报告提供材料，是贡献；不是无信息支撑的建议。'),
('CLOZE-0001','facts','stamps|tickets|signatures','历史研究采访、照片、报告，收集事实资料。'),
('CLOZE-0006','people','computers|museums|newspapers','not just pages 与致谢具体人对应。'),
('CLOZE-0007','respect','fear|surprise|impatience','准确核名和归属体现尊重。'),
('CLOZE-0008','produced','borrowed|forgotten|promised','完成工作后不只看自己产出了什么，也看谁帮助成就。'),
('CLOZE-0009','attention','space|colour|money','deserve attention 对应认真对待致谢页；不是要求物理篇幅相同。')])
add('CC-04','A Route of Her Own', '''When my younger sister Lila decided to cycle to school, I offered to show her the route I had used for years. It was quick, familiar and, in my opinion, [1]. She followed me one afternoon but looked [2] when we reached home.

“The crossing near the supermarket is busy,” she said. I told her that she would get [3] to it. The next morning, however, she asked whether we could try another way. I nearly [4], because the alternative route was longer.

Then I remembered my own first week of cycling. I had been so worried about traffic that I had missed a turn. Perhaps experience had made me [5] what the journey felt like to a beginner. I agreed to ride behind her and let her [6].

Lila chose quieter streets and stopped once to check a road sign. Our trip took six minutes [7] than mine usually did, but she arrived smiling. Over the next few days, she practised the route until she could follow it [8]. I stopped giving instructions unless she [9].

One rainy morning, a fallen branch blocked her usual path. She did not panic. She checked the nearby streets and found a safe [10]. When she told me afterwards, I realised that she had learned more than a sequence of turns. She had learned how to make a [11].

I still use my old route, and she still uses hers. Neither choice has to [12] the other. Helping her did not require me to prove that my way was [13]. It required me to listen, leave room for [14] and recognise that confidence grows when people take part in solving their own [15].''',[
('CLOZE-0007','ideal','dangerous|unknown|temporary','in my opinion与quick familiar同向，作者最初认为理想，后续才理解他人不同。'),
('CLOZE-0007','uneasy','proud|amused|sleepy','下句担心繁忙路口，是不安。'),
('CLOZE-0009','used','close|equal|blind','get used to 习惯；作者用自己熟悉的标准安慰妹妹。'),
('CLOZE-0004','refused','celebrated|apologised|succeeded','because longer，几乎拒绝，后面回忆促使改变主意。'),
('CLOZE-0008','forget','discover|describe|believe','多年经验使忘记初学者感受，不是发现。'),
('CLOZE-0008','lead','wait|rest|return','ride behind对应让她带路，与独立决策主题一致。'),
('CLOZE-0006','longer','earlier|faster|less','前文 alternative longer，所以耗时更多；不能因 smiling推为更快。'),
('CLOZE-0003','independently','accidentally|reluctantly|immediately','多次练习终能独立走，与后文独自处理障碍相连。'),
('CLOZE-0008','asked','stopped|laughed|won','除非她主动请求才给指令，体现放手而非不关心。'),
('CLOZE-0008','detour','shortcut|shelter|entrance','道路阻塞查周边街找绕行路线；不能保证更短，所以 shortcut无根据。'),
('CLOZE-0009','decision','mistake|promise|noise','make a decision 作出判断，不止记路。'),
('CLOZE-0006','replace','support|explain|follow','两人保留各自路，不必一个代替另一个。'),
('CLOZE-0007','better','different|longer|familiar','作者放弃证明自己方式更优，而不是否认路线不同。'),
('CLOZE-0003','choice','traffic|argument|payment','留出自主选择空间呼应 let her lead。'),
('CLOZE-0001','problems','meals|gifts|photographs','自行解决交通路线问题培养信心，概括全文。')])
